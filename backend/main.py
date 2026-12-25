
import os

from dotenv import load_dotenv
from contextlib import asynccontextmanager
from threading import Lock
from urllib.parse import quote

from fastapi import (
    FastAPI,
    UploadFile,
    File,
    HTTPException,
    Depends
)

from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

from pydantic import BaseModel, Field

from backend.auth import get_current_user

from backend.supabase_client import get_user_supabase

from backend.document_manager import (
    index_uploaded_pdf,
    list_documents,
    delete_document,
    download_document,
    MAX_FILE_SIZE
)

from backend.embeddings import get_embedding_model

from backend.pgvector_store import load_user_chunks

from backend.hybrid_search import create_bm25_index

from backend.reranker import get_reranker

from backend.generator import (
    retrieve_context,
    generate_answer,
    get_cited_sources
)


load_dotenv()


# Initialize resources at server startup
@asynccontextmanager
async def lifespan(app: FastAPI):

    print("Initializing Retrivex...")

    app.state.embedding_model = get_embedding_model()

    app.state.reranker = get_reranker()

    app.state.lock = Lock()

    print("Retrivex is ready!")

    yield

    print("Retrivex shutting down...")


# Create FastAPI application
app = FastAPI(
    title="Retrivex API",
    description="Enterprise AI Knowledge Assistant",
    version="2.0.0",
    lifespan=lifespan
)


# Production-ready CORS configuration
allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]


app.add_middleware(
    CORSMiddleware,

    allow_origins=allowed_origins,

    allow_credentials=False,

    allow_methods=[
        "GET",
        "POST",
        "DELETE"
    ],

    allow_headers=["*"]
)


# Question request schema
class QuestionRequest(BaseModel):

    question: str = Field(
        min_length=1,
        max_length=2000
    )


# Home endpoint
@app.get("/")
def home():

    return {
        "message": "Welcome to Retrivex API"
    }


# Public health endpoint
@app.get("/health")
def health():

    return {
        "status": "healthy"
    }


# Get authenticated user information
@app.get("/me")
def get_me(
    user=Depends(get_current_user)
):

    return {
        "user_id": user["user_id"],
        "email": user["email"]
    }


# Ask a question
@app.post("/ask")
def ask(
    request: QuestionRequest,
    user=Depends(get_current_user)
):

    question = request.question.strip()

    if not question:

        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty."
        )

    supabase = get_user_supabase(
        user["access_token"]
    )

    with app.state.lock:

        # Load authenticated user's chunks
        chunks = load_user_chunks(supabase)

        # Create user-specific BM25 index
        bm25 = create_bm25_index(chunks)

        # Retrieve relevant context
        results = retrieve_context(
            supabase,
            app.state.embedding_model,
            bm25,
            chunks,
            app.state.reranker,
            question
        )

        # Generate the final answer
        answer = generate_answer(
            question,
            results
        )

        cited_sources = get_cited_sources(
            answer,
            results
        )

        sources = []

        for number, document in cited_sources:

            sources.append({
                "citation": number,

                "file": document.metadata["source"],

                "page": document.metadata["page"],

                "document_id":
                    document.metadata["document_id"],

                "chunk_id":
                    document.metadata["chunk_id"],

                "excerpt": document.page_content
            })

    return {
        "question": question,
        "answer": answer,
        "sources": sources
    }


# Upload a PDF
@app.post("/upload")
def upload_pdf(
    file: UploadFile = File(...),
    user=Depends(get_current_user)
):

    try:

        file_bytes = file.file.read(
            MAX_FILE_SIZE + 1
        )

        with app.state.lock:

            result = index_uploaded_pdf(
                app.state.embedding_model,
                user["user_id"],
                file.filename or "uploaded.pdf",
                file_bytes
            )

        return result

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    finally:

        file.file.close()


# List authenticated user's documents
@app.get("/documents")
def get_documents(
    user=Depends(get_current_user)
):

    supabase = get_user_supabase(
        user["access_token"]
    )

    with app.state.lock:

        documents = list_documents(supabase)

    return {
        "total_documents": len(documents),
        "documents": documents
    }


# Delete a document
@app.delete("/documents/{document_id}")
def remove_document(
    document_id: str,
    user=Depends(get_current_user)
):

    try:

        with app.state.lock:

            result = delete_document(
                user["user_id"],
                document_id
            )

        return result

    except ValueError:

        raise HTTPException(
            status_code=404,
            detail="Document not found."
        )


# View original PDF
@app.get("/documents/{document_id}/pdf")
def view_pdf(
    document_id: str,
    user=Depends(get_current_user)
):

    try:

        with app.state.lock:

            file_bytes, filename = download_document(
                user["user_id"],
                document_id
            )

        encoded_filename = quote(
            filename,
            safe=""
        )

        return Response(
            content=file_bytes,

            media_type="application/pdf",

            headers={
                "Content-Disposition":
                    "inline; filename*=UTF-8''"
                    + encoded_filename,

                "Cache-Control": "private, no-store"
            }
        )

    except ValueError:

        raise HTTPException(
            status_code=404,
            detail="Document not found."
        )

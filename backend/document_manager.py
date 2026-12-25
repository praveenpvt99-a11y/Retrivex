
import hashlib
import uuid
import pymupdf

from pathlib import Path
from langchain_core.documents import Document

from backend.ingestion import create_chunks
from backend.supabase_client import get_supabase


MAX_FILE_SIZE = 20 * 1024 * 1024

BUCKET_NAME = "documents"

BATCH_SIZE = 50


# Upload and index a PDF
def index_uploaded_pdf(
    embedding_model,
    user_id,
    filename,
    file_bytes
):

    filename = Path(filename).name

    # Validate the uploaded file
    if Path(filename).suffix.lower() != ".pdf":

        raise ValueError(
            "Only PDF files are supported."
        )

    if len(file_bytes) > MAX_FILE_SIZE:

        raise ValueError(
            "Maximum file size is 20 MB."
        )

    if not file_bytes:

        raise ValueError(
            "The uploaded file is empty."
        )

    supabase = get_supabase()

    # Generate SHA-256 hash
    file_hash = hashlib.sha256(
        file_bytes
    ).hexdigest()

    # Check duplicates for this user only
    existing = (
        supabase.table("documents")
        .select("id")
        .eq("user_id", user_id)
        .eq("file_hash", file_hash)
        .limit(1)
        .execute()
    )

    if existing.data:

        return {
            "status": "duplicate",
            "document_id": existing.data[0]["id"],
            "message": "Document already indexed."
        }

    # Generate a unique document ID
    document_id = str(uuid.uuid4())

    storage_path = (
        f"{user_id}/{document_id}.pdf"
    )

    documents = []

    # Extract PDF text
    try:

        with pymupdf.open(
            stream=file_bytes,
            filetype="pdf"
        ) as pdf:

            if pdf.needs_pass:

                raise ValueError(
                    "Password-protected PDFs "
                    "are not supported."
                )

            for page_number, page in enumerate(pdf):

                text = page.get_text()

                if text.strip():

                    document = Document(
                        page_content=text,
                        metadata={
                            "document_id": document_id,
                            "source": filename,
                            "page": page_number + 1
                        }
                    )

                    documents.append(document)

    except pymupdf.FileDataError as error:

        raise ValueError(
            "Invalid or corrupted PDF."
        ) from error

    if not documents:

        raise ValueError(
            "No extractable text found in the PDF."
        )

    # Create text chunks
    chunks = create_chunks(documents)

    texts = [
        chunk.page_content
        for chunk in chunks
    ]

    # Generate vector embeddings
    embeddings = embedding_model.embed_documents(
        texts
    )

    if len(embeddings) != len(chunks):

        raise RuntimeError(
            "Embedding count does not match chunks."
        )

    # Prepare chunk records
    chunk_records = []

    for chunk, embedding in zip(
        chunks, embeddings
    ):

        chunk_records.append({
            "id": chunk.metadata["chunk_id"],
            "document_id": document_id,
            "user_id": user_id,
            "content": chunk.page_content,
            "page": chunk.metadata["page"],
            "chunk_index": chunk.metadata["chunk_index"],
            "embedding": embedding
        })

    storage_uploaded = False

    document_inserted = False

    try:

        # Upload original PDF to Supabase Storage
        supabase.storage.from_(
            BUCKET_NAME
        ).upload(
            storage_path,
            file_bytes,
            file_options={
                "content-type": "application/pdf"
            }
        )

        storage_uploaded = True

        # Insert document metadata
        supabase.table("documents").insert({
            "id": document_id,
            "user_id": user_id,
            "filename": filename,
            "file_hash": file_hash,
            "storage_path": storage_path,
            "pages": len(documents),
            "chunks": len(chunks)
        }).execute()

        document_inserted = True

        # Insert embeddings in batches
        for i in range(
            0, len(chunk_records), BATCH_SIZE
        ):

            batch = chunk_records[
                i:i + BATCH_SIZE
            ]

            supabase.table(
                "document_chunks"
            ).insert(batch).execute()

    except Exception:

        # Attempt cleanup if indexing fails
        if document_inserted:

            try:

                (
                    supabase.table("documents")
                    .delete()
                    .eq("id", document_id)
                    .eq("user_id", user_id)
                    .execute()
                )

            except Exception:

                print(
                    "Document cleanup failed."
                )

        if storage_uploaded:

            try:

                supabase.storage.from_(
                    BUCKET_NAME
                ).remove([storage_path])

            except Exception:

                print(
                    "Storage cleanup failed."
                )

        raise

    return {
        "status": "success",
        "document_id": document_id,
        "filename": filename,
        "pages_indexed": len(documents),
        "chunks_indexed": len(chunks)
    }


# List documents belonging to a user
def list_documents(supabase):

    documents = []

    offset = 0

    batch_size = 100

    while True:

        response = (
            supabase.table("documents")
            .select(
                "id, filename, pages, chunks, created_at"
            )
            .order("id")
            .range(
                offset,
                offset + batch_size - 1
            )
            .execute()
        )

        rows = response.data

        for row in rows:

            documents.append({
                "document_id": row["id"],
                "filename": row["filename"],
                "pages": row["pages"],
                "chunks": row["chunks"],
                "created_at": row["created_at"]
            })

        if len(rows) < batch_size:

            break

        offset += batch_size

    return documents


# Verify document ownership
def get_owned_document(
    supabase, user_id, document_id
):

    try:

        document_id = str(
            uuid.UUID(document_id)
        )

    except ValueError:

        raise ValueError(
            "Invalid document ID."
        )

    response = (
        supabase.table("documents")
        .select("*")
        .eq("id", document_id)
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )

    if not response.data:

        raise ValueError(
            "Document not found."
        )

    return response.data[0]


# Download the original PDF
def download_document(user_id, document_id):

    supabase = get_supabase()

    document = get_owned_document(
        supabase,
        user_id,
        document_id
    )

    file_bytes = supabase.storage.from_(
        BUCKET_NAME
    ).download(
        document["storage_path"]
    )

    return file_bytes, document["filename"]


# Delete a document
def delete_document(user_id, document_id):

    supabase = get_supabase()

    document = get_owned_document(
        supabase,
        user_id,
        document_id
    )

    # Delete original PDF from cloud storage
    supabase.storage.from_(
        BUCKET_NAME
    ).remove([
        document["storage_path"]
    ])

    # Delete metadata and associated chunks
    (
        supabase.table("documents")
        .delete()
        .eq("id", document_id)
        .eq("user_id", user_id)
        .execute()
    )

    return {
        "status": "success",
        "document_id": document_id,
        "deleted_chunks": document["chunks"]
    }

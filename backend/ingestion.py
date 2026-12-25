import pymupdf
import hashlib
import uuid

from pathlib import Path
from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter


def generate_document_id(file_path):

    file_bytes = Path(file_path).read_bytes()

    document_id = hashlib.sha256(file_bytes).hexdigest()

    return document_id


def load_pdf(file_path):

    documents = []

    document_id = generate_document_id(file_path)

    with pymupdf.open(file_path) as pdf:

        for page_number, page in enumerate(pdf):

            text = page.get_text()

            if text.strip():

                document = Document(
                    page_content=text,
                    metadata={
                        "document_id": document_id,
                        "source": Path(file_path).name,
                        "page": page_number + 1
                    }
                )

                documents.append(document)

    return documents


def load_all_pdfs(folder_path="documents"):

    all_documents = []

    pdf_files = sorted(Path(folder_path).glob("*.pdf"))

    for file_path in pdf_files:

        print(f"Loading: {file_path.name}")

        documents = load_pdf(file_path)

        all_documents.extend(documents)

    return all_documents


def create_chunks(documents):

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200
    )

    chunks = splitter.split_documents(documents)

    page_counters = {}

    for chunk in chunks:

        document_id = chunk.metadata["document_id"]

        page = chunk.metadata["page"]

        key = (document_id, page)

        chunk_index = page_counters.get(key, 0)

        page_counters[key] = chunk_index + 1

        chunk_id = str(
            uuid.uuid5(
                uuid.NAMESPACE_URL,
                f"{document_id}:{page}:{chunk_index}"
            )
        )

        chunk.metadata["chunk_id"] = chunk_id

        chunk.metadata["chunk_index"] = chunk_index

    return chunks


if __name__ == "__main__":

    documents = load_all_pdfs()

    chunks = create_chunks(documents)

    print(f"\nTotal pages loaded: {len(documents)}")

    print(f"Total chunks created: {len(chunks)}")

    if chunks:

        print("\nFirst chunk:")

        print(chunks[0].page_content)

        print("\nMetadata:")

        print(chunks[0].metadata)
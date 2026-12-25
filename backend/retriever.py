from langchain_qdrant import QdrantVectorStore
from langchain_core.documents import Document

from backend.embeddings import get_embedding_model

from backend.vector_store import (
    COLLECTION_NAME,
    DATABASE_PATH
)


def load_vector_store():

    model = get_embedding_model()

    database = QdrantVectorStore.from_existing_collection(
        embedding=model,
        path=DATABASE_PATH,
        collection_name=COLLECTION_NAME
    )

    return database


def retrieve_documents(database, question, k=3):

    results = database.similarity_search_with_score(
        query=question,
        k=k
    )

    return results


def load_all_chunks(database):

    chunks = []

    offset = None

    while True:

        records, next_offset = database.client.scroll(
            collection_name=COLLECTION_NAME,
            limit=100,
            offset=offset,
            with_payload=True,
            with_vectors=False
        )

        for record in records:

            payload = record.payload

            document = Document(
                page_content=payload["page_content"],
                metadata=payload["metadata"]
            )

            chunks.append(document)

        if next_offset is None:
            break

        offset = next_offset

    return chunks


if __name__ == "__main__":

    database = load_vector_store()

    try:

        chunks = load_all_chunks(database)

        print(f"Total chunks loaded: {len(chunks)}")

        sources = sorted({
            chunk.metadata["source"]
            for chunk in chunks
        })

        print("\nAvailable documents:")

        for source in sources:
            print(source)

    finally:

        database.client.close()
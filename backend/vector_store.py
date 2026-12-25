from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams
from langchain_qdrant import QdrantVectorStore

from backend.ingestion import load_all_pdfs, create_chunks
from backend.embeddings import get_embedding_model


COLLECTION_NAME = "retrivex_documents_v2"
DATABASE_PATH = "qdrant_data"


def create_vector_store(chunks):

    model = get_embedding_model()

    client = QdrantClient(path=DATABASE_PATH)

    try:

        # Create collection only if it does not exist
        if not client.collection_exists(COLLECTION_NAME):

            client.create_collection(
                collection_name=COLLECTION_NAME,
                vectors_config=VectorParams(
                    size=384,
                    distance=Distance.COSINE
                )
            )

        database = QdrantVectorStore(
            client=client,
            collection_name=COLLECTION_NAME,
            embedding=model
        )

        # Remove duplicate chunk IDs from input
        unique_chunks = {
            chunk.metadata["chunk_id"]: chunk
            for chunk in chunks
        }

        chunk_ids = list(unique_chunks.keys())

        existing_ids = set()

        # Check which chunks already exist
        for i in range(0, len(chunk_ids), 100):

            records = client.retrieve(
                collection_name=COLLECTION_NAME,
                ids=chunk_ids[i:i + 100],
                with_payload=False,
                with_vectors=False
            )

            existing_ids.update(
                str(record.id) for record in records
            )

        # Select only new chunks
        new_chunks = [
            chunk
            for chunk_id, chunk in unique_chunks.items()
            if chunk_id not in existing_ids
        ]

        print(f"Existing chunks skipped: {len(existing_ids)}")

        print(f"New chunks to index: {len(new_chunks)}")

        if new_chunks:

            database.add_documents(
                documents=new_chunks,
                ids=[
                    chunk.metadata["chunk_id"]
                    for chunk in new_chunks
                ]
            )

            print("New chunks indexed successfully.")

        else:

            print("No new chunks to index.")

        total = client.count(
            collection_name=COLLECTION_NAME,
            exact=True
        ).count

        print(f"Total chunks in Qdrant: {total}")

        return database

    except Exception:

        client.close()

        raise


if __name__ == "__main__":

    documents = load_all_pdfs()

    chunks = create_chunks(documents)

    database = create_vector_store(chunks)

    database.client.close()
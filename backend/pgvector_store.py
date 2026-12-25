
from langchain_core.documents import Document

from backend.supabase_client import get_user_supabase


# Semantic search using pgvector
def semantic_search(
    supabase, embedding_model, question, k=5
):

    query_vector = embedding_model.embed_query(
        question
    )

    response = supabase.rpc(
        "match_document_chunks",
        {
            "query_embedding": query_vector,
            "match_count": k
        }
    ).execute()

    results = []

    for row in response.data:

        document = Document(
            page_content=row["content"],
            metadata={
                "document_id": row["document_id"],
                "chunk_id": row["chunk_id"],
                "source": row["filename"],
                "page": row["page"],
                "chunk_index": row["chunk_index"]
            }
        )

        results.append(
            (document, float(row["similarity"]))
        )

    return results


# Load chunks belonging to the authenticated user
def load_user_chunks(supabase):

    chunks = []

    offset = 0
    batch_size = 100

    while True:

        response = (
            supabase.table("document_chunks")
            .select(
                "id, document_id, content, page, "
                "chunk_index, documents(filename)"
            )
            .order("id")
            .range(
                offset,
                offset + batch_size - 1
            )
            .execute()
        )

        rows = response.data

        if not rows:

            break

        for row in rows:

            document = Document(
                page_content=row["content"],
                metadata={
                    "document_id": row["document_id"],
                    "chunk_id": row["id"],
                    "source": row["documents"]["filename"],
                    "page": row["page"],
                    "chunk_index": row["chunk_index"]
                }
            )

            chunks.append(document)

        if len(rows) < batch_size:

            break

        offset += batch_size

    return chunks


# Create a user-specific database client
def load_user_vector_store(access_token):

    return get_user_supabase(access_token)

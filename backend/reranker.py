from sentence_transformers import CrossEncoder

from backend.hybrid_search import (
    create_bm25_index,
    hybrid_search
)

from backend.retriever import (
    load_vector_store,
    load_all_chunks
)


def get_reranker():

    model = CrossEncoder(
        "cross-encoder/ms-marco-MiniLM-L-6-v2"
    )

    return model


def rerank_documents(model, question, results, k=3):

    if not results:

        return []

    pairs = [
        (question, document.page_content)
        for document, score in results
    ]

    scores = model.predict(pairs)

    reranked_results = [
        (document, float(score))
        for (document, old_score), score
        in zip(results, scores)
    ]

    reranked_results.sort(
        key=lambda x: x[1],
        reverse=True
    )

    # Relevance threshold filtering
    filtered_results = [
        (document, score)
        for document, score in reranked_results
        if score >= 0
    ]

    return filtered_results[:k]


if __name__ == "__main__":

    database = load_vector_store()

    try:

        chunks = load_all_chunks(database)

        bm25 = create_bm25_index(chunks)

        model = get_reranker()

        question = input("Enter your question: ")

        results = hybrid_search(
            database, bm25, chunks, question, k=10
        )

        final_results = rerank_documents(
            model, question, results, k=3
        )

        for i, (document, score) in enumerate(final_results):

            print(f"\nResult {i+1}")

            print(f"Reranker Score: {score:.4f}")

            print(f"Content: {document.page_content}")

            print(f"Metadata: {document.metadata}")

        if not final_results:

            print("No relevant chunks found.")

    finally:

        database.client.close()
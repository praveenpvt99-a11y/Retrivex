
import re

from rank_bm25 import BM25Okapi

from backend.pgvector_store import semantic_search


# Convert text into lowercase tokens
def tokenize(text):

    return re.findall(r"\b\w+\b", text.lower())


# Create BM25 index
def create_bm25_index(chunks):

    if not chunks:

        return None

    tokenized_chunks = [
        tokenize(chunk.page_content)
        for chunk in chunks
    ]

    bm25 = BM25Okapi(tokenized_chunks)

    return bm25


# Keyword-based search
def bm25_search(bm25, chunks, question, k=5):

    if bm25 is None:

        return []

    tokenized_question = tokenize(question)

    scores = bm25.get_scores(
        tokenized_question
    )

    ranked_indices = sorted(
        range(len(scores)),
        key=lambda i: scores[i],
        reverse=True
    )

    results = []

    for i in ranked_indices[:k]:

        if scores[i] > 0:

            results.append(
                (chunks[i], scores[i])
            )

    return results


# Combine semantic and keyword rankings
def reciprocal_rank_fusion(
    semantic_results, bm25_results
):

    fused_scores = {}

    documents = {}

    for results in [
        semantic_results,
        bm25_results
    ]:

        for rank, (document, score) in enumerate(
            results, start=1
        ):

            chunk_id = document.metadata["chunk_id"]

            if chunk_id not in fused_scores:

                fused_scores[chunk_id] = 0

            fused_scores[chunk_id] += (
                1 / (60 + rank)
            )

            documents[chunk_id] = document

    ranked_chunks = sorted(
        fused_scores,
        key=lambda x: fused_scores[x],
        reverse=True
    )

    return [
        (documents[chunk_id], fused_scores[chunk_id])
        for chunk_id in ranked_chunks
    ]


# Hybrid search using pgvector and BM25
def hybrid_search(
    supabase,
    embedding_model,
    bm25,
    chunks,
    question,
    k=10
):

    if not chunks:

        return []

    semantic_results = semantic_search(
        supabase,
        embedding_model,
        question,
        k=5
    )

    bm25_results = bm25_search(
        bm25,
        chunks,
        question,
        k=5
    )

    fused_results = reciprocal_rank_fusion(
        semantic_results,
        bm25_results
    )

    return fused_results[:k]

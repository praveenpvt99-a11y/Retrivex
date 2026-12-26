import os
import numpy as np
from tokenizers import Tokenizer

from backend.onnx_utils import create_onnx_session, resolve_hf_file


RERANKER_MODEL_REPO = "cross-encoder/ms-marco-MiniLM-L-6-v2"
DEFAULT_ONNX_RERANKER_FILE = "onnx/model_quint8_avx2.onnx"
DEFAULT_MAX_SEQ_LENGTH = 512
DEFAULT_BATCH_SIZE = 5
RELEVANCE_THRESHOLD = 0.0


class OnnxCrossEncoder:
    """Lightweight quantized ONNX Runtime CrossEncoder matching ms-marco-MiniLM-L-6-v2."""

    def __init__(
        self,
        model_name: str = RERANKER_MODEL_REPO,
        onnx_filename: str | None = None,
        max_seq_length: int = DEFAULT_MAX_SEQ_LENGTH,
        batch_size: int = DEFAULT_BATCH_SIZE,
    ):
        self.model_name = model_name
        self.onnx_filename = onnx_filename or os.getenv(
            "ONNX_RERANKER_FILE", DEFAULT_ONNX_RERANKER_FILE
        )
        self.max_seq_length = max_seq_length
        self.batch_size = max(1, batch_size)

        model_path = resolve_hf_file(self.model_name, self.onnx_filename)
        tokenizer_path = resolve_hf_file(self.model_name, "tokenizer.json")

        self.tokenizer = Tokenizer.from_file(tokenizer_path)
        pad_id = self.tokenizer.token_to_id("[PAD]")
        if pad_id is None:
            pad_id = 0

        self.tokenizer.enable_truncation(
            max_length=self.max_seq_length,
            strategy="longest_first",
        )
        self.tokenizer.enable_padding(pad_id=pad_id, pad_token="[PAD]")

        self.session = create_onnx_session(model_path)
        self._input_names = {inp.name for inp in self.session.get_inputs()}

    def predict(self, pairs: list[tuple[str, str]]) -> list[float]:
        if not pairs:
            return []

        all_scores: list[float] = []
        for start in range(0, len(pairs), self.batch_size):
            batch = pairs[start:start + self.batch_size]
            encodings = self.tokenizer.encode_batch(batch)

            input_ids = np.asarray(
                [enc.ids for enc in encodings], dtype=np.int64
            )
            attention_mask = np.asarray(
                [enc.attention_mask for enc in encodings], dtype=np.int64
            )

            feeds = {
                "input_ids": input_ids,
                "attention_mask": attention_mask,
            }
            if "token_type_ids" in self._input_names:
                feeds["token_type_ids"] = np.asarray(
                    [enc.type_ids for enc in encodings], dtype=np.int64
                )

            # sbert_ce_default_activation_function is Identity -> return raw logits
            logits = self.session.run(None, feeds)[0].astype(
                np.float32, copy=False
            )
            flat_logits = logits.reshape(-1)
            all_scores.extend(float(s) for s in flat_logits)

        return all_scores


def get_reranker() -> OnnxCrossEncoder:
    return OnnxCrossEncoder()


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

    # Relevance threshold filtering (matches raw-logit Identity semantics)
    filtered_results = [
        (document, score)
        for document, score in reranked_results
        if score >= RELEVANCE_THRESHOLD
    ]

    return filtered_results[:k]


if __name__ == "__main__":
    from backend.hybrid_search import create_bm25_index, hybrid_search
    from backend.retriever import load_vector_store, load_all_chunks

    database = load_vector_store()

    try:
        chunks = load_all_chunks(database)
        bm25 = create_bm25_index(chunks)
        model = get_reranker()

        question = input("Enter your question: ")
        results = hybrid_search(database, bm25, chunks, question, k=10)
        final_results = rerank_documents(model, question, results, k=3)

        for i, (document, score) in enumerate(final_results):
            print(f"\nResult {i+1}")
            print(f"Reranker Score: {score:.4f}")
            print(f"Content: {document.page_content}")
            print(f"Metadata: {document.metadata}")

        if not final_results:
            print("No relevant chunks found.")

    finally:
        database.client.close()

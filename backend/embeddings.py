import os
import numpy as np
from tokenizers import Tokenizer

from backend.onnx_utils import create_onnx_session, resolve_hf_file


EMBEDDING_MODEL_REPO = "sentence-transformers/all-MiniLM-L6-v2"
DEFAULT_ONNX_EMBEDDING_FILE = "onnx/model_quint8_avx2.onnx"
DEFAULT_MAX_SEQ_LENGTH = 256
DEFAULT_BATCH_SIZE = 8


class OnnxEmbeddingModel:
    """Lightweight quantized ONNX Runtime embedding model matching all-MiniLM-L6-v2."""

    def __init__(
        self,
        model_name: str = EMBEDDING_MODEL_REPO,
        onnx_filename: str | None = None,
        max_seq_length: int = DEFAULT_MAX_SEQ_LENGTH,
        batch_size: int = DEFAULT_BATCH_SIZE,
    ):
        self.model_name = model_name
        self.onnx_filename = onnx_filename or os.getenv(
            "ONNX_EMBEDDING_FILE", DEFAULT_ONNX_EMBEDDING_FILE
        )
        self.max_seq_length = max_seq_length
        self.batch_size = max(1, batch_size)

        model_path = resolve_hf_file(self.model_name, self.onnx_filename)
        tokenizer_path = resolve_hf_file(self.model_name, "tokenizer.json")

        self.tokenizer = Tokenizer.from_file(tokenizer_path)
        pad_id = self.tokenizer.token_to_id("[PAD]")
        if pad_id is None:
            pad_id = 0

        # Override tokenizer.json's baked 128-token defaults to match
        # sentence_bert_config.json (max_seq_length=256) with dynamic batch padding.
        self.tokenizer.enable_truncation(max_length=self.max_seq_length)
        self.tokenizer.enable_padding(pad_id=pad_id, pad_token="[PAD]")

        self.session = create_onnx_session(model_path)
        self._input_names = {inp.name for inp in self.session.get_inputs()}

    def _encode_batch(self, texts: list[str]) -> np.ndarray:
        encodings = self.tokenizer.encode_batch(texts)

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

        last_hidden_state = self.session.run(None, feeds)[0].astype(
            np.float32, copy=False
        )

        # Attention-mask-aware mean pooling (matches 1_Pooling/config.json)
        mask_expanded = np.expand_dims(attention_mask, axis=-1).astype(np.float32)
        sum_embeddings = np.sum(last_hidden_state * mask_expanded, axis=1)
        sum_mask = np.clip(np.sum(mask_expanded, axis=1), a_min=1e-9, a_max=None)
        pooled = sum_embeddings / sum_mask

        # L2 normalization (matches 2_Normalize module in modules.json)
        norms = np.clip(
            np.linalg.norm(pooled, axis=1, keepdims=True),
            a_min=1e-12,
            a_max=None,
        )
        return pooled / norms

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        if not texts:
            return []

        vectors: list[list[float]] = []
        for start in range(0, len(texts), self.batch_size):
            batch = texts[start:start + self.batch_size]
            normalized = self._encode_batch(batch)
            vectors.extend(normalized.tolist())

        return vectors

    def embed_query(self, text: str) -> list[float]:
        return self._encode_batch([text])[0].tolist()


def get_embedding_model() -> OnnxEmbeddingModel:
    return OnnxEmbeddingModel()


if __name__ == "__main__":
    from backend.ingestion import load_pdf, create_chunks

    documents = load_pdf("documents/sample.pdf")
    chunks = create_chunks(documents)

    model = get_embedding_model()
    texts = [chunk.page_content for chunk in chunks]
    vectors = model.embed_documents(texts)

    print("Total chunks:", len(chunks))
    print("Total vectors:", len(vectors))
    print("Vector dimensions:", len(vectors[0]))
    print("First 10 values:", vectors[0][:10])

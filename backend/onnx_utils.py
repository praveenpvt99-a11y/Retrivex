import os
import onnxruntime as ort
from huggingface_hub import hf_hub_download


def _env_bool(name: str, default: bool) -> bool:
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _env_int(name: str, default: int) -> int:
    raw = os.getenv(name)
    if raw is None:
        return default
    try:
        value = int(raw.strip())
        return value if value > 0 else default
    except ValueError:
        return default


def resolve_hf_file(repo_id: str, filename: str) -> str:
    """Resolve a Hugging Face model file from local cache first, downloading if absent."""
    try:
        return hf_hub_download(
            repo_id=repo_id,
            filename=filename,
            local_files_only=True,
        )
    except Exception:
        return hf_hub_download(
            repo_id=repo_id,
            filename=filename,
        )


def create_onnx_session(model_path: str) -> ort.InferenceSession:
    """Create a low-memory CPU ONNX Runtime session suitable for 512 MB containers."""
    options = ort.SessionOptions()
    options.intra_op_num_threads = _env_int("ONNX_INTRA_OP_THREADS", 1)
    options.inter_op_num_threads = _env_int("ONNX_INTER_OP_THREADS", 1)
    options.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
    options.enable_cpu_mem_arena = _env_bool("ONNX_ENABLE_MEM_ARENA", False)
    options.enable_mem_pattern = _env_bool("ONNX_ENABLE_MEM_PATTERN", False)
    options.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_BASIC

    return ort.InferenceSession(
        model_path,
        sess_options=options,
        providers=["CPUExecutionProvider"],
    )


def resolve_pad_id(tokenizer, pad_token: str = "[PAD]", default: int = 0) -> int:
    """Resolve the padding token ID across tokenizers API variants."""
    token_to_id = getattr(tokenizer, "token_to_id", None)
    if callable(token_to_id):
        pad_id = token_to_id(pad_token)
        if pad_id is not None:
            return int(pad_id)

    get_vocab = getattr(tokenizer, "get_vocab", None)
    if callable(get_vocab):
        vocab = get_vocab()
        if isinstance(vocab, dict) and pad_token in vocab:
            return int(vocab[pad_token])

    return default


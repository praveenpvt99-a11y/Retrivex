FROM python:3.12-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HF_HOME=/app/model_cache \
    OMP_NUM_THREADS=1 \
    OPENBLAS_NUM_THREADS=1 \
    MKL_NUM_THREADS=1 \
    TOKENIZERS_PARALLELISM=false \
    ONNX_INTRA_OP_THREADS=1 \
    ONNX_INTER_OP_THREADS=1 \
    ONNX_ENABLE_MEM_ARENA=0 \
    ONNX_ENABLE_MEM_PATTERN=0

RUN apt-get update && apt-get install -y --no-install-recommends \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .

RUN pip install --no-cache-dir -r requirements.txt

# Pre-cache quantized ONNX models (~45 MB total) to speed up startup and avoid runtime downloads
RUN python -c "from huggingface_hub import hf_hub_download; \
    [hf_hub_download(repo_id=repo, filename=fn) \
     for repo in ('sentence-transformers/all-MiniLM-L6-v2', 'cross-encoder/ms-marco-MiniLM-L-6-v2') \
     for fn in ('onnx/model_quint8_avx2.onnx', 'tokenizer.json', 'config.json')]"

COPY backend ./backend

EXPOSE 8000

CMD ["sh", "-c", "python -m uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1"]

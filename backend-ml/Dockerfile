# ── NutriVision ML service ──────────────────────────────────────────────
# Optional deployment path: works on Render as a *Docker* web service.
# (The native Python runtime also works now — tesserocr ships its own
# libtesseract, so no apt-get is strictly required.)
#
#   Root Directory: backend-ml
#   Runtime:        Docker
#   Health Check:   /health
# ────────────────────────────────────────────────────────────────────────
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    # Keep numeric libs single-threaded: threads multiply per-process memory
    # and Render's free instance only has 512 MB.
    OMP_NUM_THREADS=1 \
    OPENBLAS_NUM_THREADS=1 \
    MKL_NUM_THREADS=1 \
    NUMEXPR_NUM_THREADS=1

# Tesseract packages are a belt-and-braces fallback for pytesseract;
# the primary tesserocr backend bundles its own libtesseract.
RUN apt-get update && apt-get install -y --no-install-recommends \
        tesseract-ocr \
        tesseract-ocr-eng \
        libglib2.0-0 \
        libgomp1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Render injects PORT (defaults to 10000). One worker + threads keeps RSS low;
# gunicorn replaces the Flask dev server.
ENV PORT=10000
EXPOSE 10000

CMD ["sh", "-c", "gunicorn --workers 1 --threads 4 --timeout 180 --bind 0.0.0.0:${PORT} app:app"]

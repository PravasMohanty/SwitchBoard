
# ==========================================
# SwitchBoard - Production Dockerfile
# ==========================================

FROM python:3.14-alpine

# Prevent Python from writing bytecode files
ENV PYTHONDONTWRITEBYTECODE=1

# Ensure logs are sent directly to container output
ENV PYTHONUNBUFFERED=1

# Disable pip cache
ENV PIP_NO_CACHE_DIR=1

# Application directory
WORKDIR /app

# Create a non-root application user
RUN addgroup -S appgroup \
    && adduser -S -G appgroup -h /app appuser

# Install Python dependencies first for better build caching
COPY requirements.txt .

RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir -r requirements.txt

# Copy application source
COPY --chown=appuser:appgroup . .

# Switch to non-root user
USER appuser

# Application port
EXPOSE 8000

# Container health check
HEALTHCHECK --interval=30s \
    --timeout=5s \
    --start-period=15s \
    --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=3)" || exit 1

# Start production server
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]

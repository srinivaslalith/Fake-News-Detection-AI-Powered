#FROM python:3.10-slim

#WORKDIR /app

#COPY requirements.txt .
#RUN pip install --no-cache-dir -r requirements.txt

#COPY . .

#EXPOSE 8000

# If using FastAPI:
#CMD ["uvicorn", "test_api:app", "--host", "0.0.0.0", "--port", "8000"]

# If using Flask, replace with:
# CMD ["python", "test_api.py"]

# =============================
# Stage 1: Build dependencies
# =============================
FROM python:3.10-slim AS builder

# Set working directory
WORKDIR /app

# Install tools required to compile packages (temporary)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential gcc \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements and install them into /install (not system-wide)
COPY requirements.txt .
RUN pip install --no-cache-dir --prefix=/install -r requirements.txt


# =============================
# Stage 2: Runtime (final image)
# =============================
FROM python:3.10-slim

# Set working directory
WORKDIR /app

# Copy installed dependencies from builder
COPY --from=builder /install /usr/local

# Copy only your source code
COPY . .

# Expose API port
EXPOSE 8000

# Run FastAPI (main.py inside app/ folder)
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]



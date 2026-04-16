FROM python:3.11-slim
WORKDIR /app

# System deps
RUN apt-get update && apt-get install -y gcc g++ curl && rm -rf /var/lib/apt/lists/*

# Python deps (docker-compose builds from project root, so paths are relative to root)
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Application code
COPY backend/ .

# Career dataset
RUN mkdir -p /app/data
COPY data/careers.json /app/data/careers.json

# Upload dir
RUN mkdir -p /tmp/uploads

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]

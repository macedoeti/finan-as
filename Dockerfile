FROM node:22-alpine AS frontend-builder
WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim
WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV DATA_DIR=/data
ENV DATABASE_PATH=/data/transformacao_carreira.db

COPY backend/requirements.txt /app/backend/requirements.txt
RUN pip install --no-cache-dir -r /app/backend/requirements.txt

COPY backend/ /app/backend/
COPY frontend/ /app/frontend/
COPY --from=frontend-builder /app/frontend/dist /app/frontend/dist

RUN mkdir -p /data

EXPOSE 10000

CMD ["gunicorn", "--chdir", "/app", "backend.app:app", "--bind", "0.0.0.0:10000"]

FROM node:22-bookworm-slim AS frontend-build

WORKDIR /build
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ ./backend/
COPY scripts/ ./scripts/

COPY --from=frontend-build /build/dist ./frontend/dist

ENV PYTHONUNBUFFERED=1

EXPOSE 10000

CMD ["sh", "scripts/start.sh"]

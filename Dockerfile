FROM node:20-slim AS frontend-build

WORKDIR /frontend

ARG VITE_API_BASE_URL=/
ARG VITE_API_URL=/
ARG VITE_APP_MODE=prod
ARG VITE_USE_MOCKS=false

ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ENV VITE_API_URL=${VITE_API_URL}
ENV VITE_APP_MODE=${VITE_APP_MODE}
ENV VITE_USE_MOCKS=${VITE_USE_MOCKS}

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

FROM python:3.11-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

COPY backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/app ./app
COPY --from=frontend-build /frontend/dist ./frontend_dist

EXPOSE 8080

CMD exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8080}

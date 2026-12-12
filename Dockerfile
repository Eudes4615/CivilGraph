FROM node:22-bookworm-slim AS frontend-build
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/root/.local/bin:${PATH}"
WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl openssh-client \
    && rm -rf /var/lib/apt/lists/* \
    && curl -fsSLo /tmp/install-relate.sh https://relatedb.ai/install.sh \
    && sh /tmp/install-relate.sh \
    && cp /root/.local/bin/relate /usr/local/bin/relate \
    && rm -f /tmp/install-relate.sh

COPY requirements.txt ./
RUN python -m pip install --no-cache-dir -r requirements.txt
COPY backend/ ./backend/
COPY data/ ./data/
COPY --from=frontend-build /build/frontend/dist ./frontend/dist
COPY deploy/render-entrypoint.sh ./deploy/render-entrypoint.sh
RUN chmod +x ./deploy/render-entrypoint.sh

ENV RELATE_URL=http://127.0.0.1:7474 \
    RELATE_NAMESPACE=neo4j \
    RELATE_AUTH_FILE=/app/data/civilgraph-demo-v3.auth-token \
    CIVILGRAPH_CORS_ORIGINS=*

EXPOSE 10000
ENTRYPOINT ["/app/deploy/render-entrypoint.sh"]

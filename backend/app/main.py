import asyncio
import logging
import math
import os
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.relate_client import RelateClient, RelateError

PROJECT_ROOT = Path(__file__).resolve().parents[2]
FRONTEND_DIST = PROJECT_ROOT / "frontend" / "dist"
load_dotenv(PROJECT_ROOT / ".env")

logger = logging.getLogger("civilgraph")

@asynccontextmanager
async def lifespan(app: FastAPI):
    client = RelateClient.from_environment()
    app.state.relate_client = client

    try:
        yield
    finally:
        await client.close()

app = FastAPI(
    title="CivilGraph API",
    description=(
        "API d'exploration d'une base de connaissances "
        "sur les pathologies du genie civil."
    ),
    version="0.2.0",
    lifespan=lifespan,
)

origins = [
    origin.strip()
    for origin in os.getenv(
        "CIVILGRAPH_CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["Content-Type"],
)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    response.headers.setdefault(
        "Permissions-Policy", "camera=(), microphone=(), geolocation=()"
    )
    return response

@app.exception_handler(RelateError)
async def relate_error_handler(request: Request, exc: RelateError):
    logger.warning("Relate indisponible pour %s: %s", request.url.path, exc)
    return JSONResponse(
        status_code=503,
        content={
            "detail": "Le service de connaissances est temporairement indisponible."
        },
    )

def get_relate(request: Request) -> RelateClient:
    return request.app.state.relate_client


def first_label(row: dict, key: str) -> str:
    labels = row.get(key)
    if not isinstance(labels, list) or not labels or not isinstance(labels[0], str):
        return "Unknown"
    return labels[0]


def properties(row: dict, key: str) -> dict:
    value = row.get(key)
    return value if isinstance(value, dict) else {}

@app.get("/")
async def root():
    index_file = FRONTEND_DIST / "index.html"
    if index_file.is_file():
        return FileResponse(index_file)
    return {
        "application": "CivilGraph",
        "api_version": "0.2.0",
        "documentation": "/docs",
        "status": "running",
    }

@app.get("/api/health")
async def health(request: Request):
    client = get_relate(request)

    node_rows, relationship_rows = await asyncio.gather(
        client.query(
            "MATCH (n) RETURN count(n) AS total_nodes"
        ),
        client.query(
            "MATCH ()-[r]->() "
            "RETURN count(r) AS total_relationships"
        ),
    )

    if not node_rows or not relationship_rows:
        raise RelateError("Réponse de santé Relate vide.")

    return {
        "status": "ok",
        "relate": "connected",
        "namespace": client.namespace,
        "node_count": node_rows[0].get("total_nodes", 0),
        "relationship_count": relationship_rows[0].get("total_relationships", 0),
        "read_only": True,
    }

@app.get("/api/knowledge/graph")
async def knowledge_graph(request: Request):
    client = get_relate(request)

    node_rows, edge_rows = await asyncio.gather(
        client.query(
            "MATCH (n) "
            "RETURN labels(n) AS labels, "
            "properties(n) AS properties "
            "ORDER BY labels(n)[0] LIMIT 501"
        ),
        client.query(
            "MATCH (source)-[r]->(target) "
            "RETURN labels(source) AS source_labels, "
            "properties(source) AS source_properties, "
            "type(r) AS relation, "
            "properties(r) AS relationship_properties, "
            "labels(target) AS target_labels, "
            "properties(target) AS target_properties "
            "ORDER BY relation LIMIT 1001"
        ),
    )

    node_limit = 500
    relationship_limit = 1000
    nodes_truncated = len(node_rows) > node_limit
    relationships_truncated = len(edge_rows) > relationship_limit

    nodes = []

    for row in node_rows[:node_limit]:
        node_type = first_label(row, "labels")
        node_properties = properties(row, "properties")
        name = str(node_properties.get("name") or "Sans nom")
        public_properties = {
            key: node_properties[key]
            for key in (
                "name", "description", "category", "direction", "weight", "unit",
                "url", "title", "organization", "publication_date", "evidence_status",
                "repair_evidence_status",
            )
            if key in node_properties
        }

        nodes.append({
            "id": f"{node_type}:{name}",
            "type": node_type,
            **public_properties,
        })

    edges = []

    for row in edge_rows[:relationship_limit]:
        source_type = first_label(row, "source_labels")
        target_type = first_label(row, "target_labels")
        source_name = str(properties(row, "source_properties").get("name") or "Sans nom")
        target_name = str(properties(row, "target_properties").get("name") or "Sans nom")
        relation = row.get("relation")
        if not isinstance(relation, str) or not relation:
            continue

        edge = {
            "source": f"{source_type}:{source_name}",
            "target": f"{target_type}:{target_name}",
            "type": relation,
        }
        score = properties(row, "relationship_properties").get("score")
        if isinstance(score, (int, float)) and not isinstance(score, bool):
            try:
                if math.isfinite(score):
                    edge["score"] = score
            except OverflowError:
                pass
        relationship_properties = properties(row, "relationship_properties")
        for key in (
            "scope", "limitation", "evidence_title", "evidence_organization",
            "evidence_url", "evidence_source", "evidence_status",
        ):
            value = relationship_properties.get(key)
            if isinstance(value, str) and value:
                edge[key] = value
        edges.append(edge)

    return {
        "node_count": len(nodes),
        "relationship_count": len(edges),
        "nodes": nodes,
        "relationships": edges,
        "truncated": {
            "nodes": nodes_truncated,
            "relationships": relationships_truncated,
        },
        "limits": {
            "nodes": node_limit,
            "relationships": relationship_limit,
        },
    }

async def fetch_pathologies(client: RelateClient):
    pathology_rows, relation_rows = await asyncio.gather(
        client.query(
            "MATCH (p:Pathology) "
            "RETURN p.name AS name, "
            "p.description AS description, "
            "p.repair_evidence_status AS repair_evidence_status "
            "ORDER BY name LIMIT 100"
        ),
        client.query(
            "MATCH (p:Pathology)-[r]->(target) "
            "RETURN p.name AS pathology, "
            "type(r) AS relation, "
            "properties(r) AS relation_properties, "
            "target.name AS target_name, "
            "target.category AS target_category "
            "ORDER BY pathology, relation, target_name LIMIT 500"
        ),
    )

    relation_fields = {
        "MAY_BE_ASSOCIATED_WITH": "possible_causes",
        "CAN_BE_INVESTIGATED_BY": "investigation_methods",
        "POSSIBLE_TREATMENT": "possible_treatments",
    }

    results = {}

    for row in pathology_rows:
        name = row.get("name")
        if not isinstance(name, str) or not name:
            continue
        results[name] = {
            "name": name,
            "description": row.get("description"),
            "repair_evidence_status": row.get("repair_evidence_status"),
            "possible_causes": [],
            "investigation_methods": [],
            "possible_treatments": [],
        }

    for row in relation_rows:
        pathology_name = row.get("pathology")
        relation = row.get("relation")
        field = relation_fields.get(relation)

        if field is None or pathology_name not in results:
            continue

        target_name = row.get("target_name")
        if not target_name:
            continue

        item = {"name": target_name}
        category = row.get("target_category")

        if category:
            item["category"] = str(category)

        if field == "possible_treatments":
            relation_properties = properties(row, "relation_properties")
            for key in (
                "scope", "limitation", "evidence_title", "evidence_organization",
                "evidence_url", "evidence_source", "evidence_status",
            ):
                value = relation_properties.get(key)
                if isinstance(value, str) and value:
                    item[key] = value

        bucket = results[pathology_name][field]

        if not any(existing["name"] == target_name for existing in bucket):
            bucket.append(item)

    return list(results.values())

@app.get("/api/pathologies")
async def list_pathologies(request: Request):
    return await fetch_pathologies(get_relate(request))

@app.get("/api/pathologies/{pathology_name}")
async def get_pathology(pathology_name: str, request: Request):
    pathologies = await fetch_pathologies(get_relate(request))

    for pathology in pathologies:
        if pathology["name"].casefold() == pathology_name.casefold():
            return pathology

    raise HTTPException(status_code=404, detail="Pathologie inconnue.")


if FRONTEND_DIST.is_dir():
    app.mount(
        "/",
        StaticFiles(directory=FRONTEND_DIST, html=True),
        name="frontend",
    )

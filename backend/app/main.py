import asyncio
import os
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.relate_client import RelateClient, RelateError

PROJECT_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(PROJECT_ROOT / ".env")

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
    version="0.1.0",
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

@app.exception_handler(RelateError)
async def relate_error_handler(request: Request, exc: RelateError):
    return JSONResponse(
        status_code=503,
        content={"detail": str(exc)},
    )

def get_relate(request: Request) -> RelateClient:
    return request.app.state.relate_client

@app.get("/")
async def root():
    return {
        "application": "CivilGraph",
        "api_version": "0.1.0",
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

    return {
        "status": "ok",
        "relate": "connected",
        "namespace": client.namespace,
        "node_count": node_rows[0]["total_nodes"],
        "relationship_count": relationship_rows[0]["total_relationships"],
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
            "ORDER BY labels(n)[0] LIMIT 500"
        ),
        client.query(
            "MATCH (source)-[r]->(target) "
            "RETURN labels(source) AS source_labels, "
            "properties(source) AS source_properties, "
            "type(r) AS relation, "
            "labels(target) AS target_labels, "
            "properties(target) AS target_properties "
            "ORDER BY relation LIMIT 1000"
        ),
    )

    nodes = []

    for row in node_rows:
        labels = row.get("labels") or ["Unknown"]
        properties = row.get("properties") or {}
        node_type = labels[0]
        name = properties.get("name", "Sans nom")

        nodes.append({
            "id": f"{node_type}:{name}",
            "type": node_type,
            **properties,
        })

    edges = []

    for row in edge_rows:
        source_labels = row.get("source_labels") or ["Unknown"]
        target_labels = row.get("target_labels") or ["Unknown"]
        source_properties = row.get("source_properties") or {}
        target_properties = row.get("target_properties") or {}

        source_type = source_labels[0]
        target_type = target_labels[0]
        source_name = source_properties.get("name", "Sans nom")
        target_name = target_properties.get("name", "Sans nom")

        edges.append({
            "source": f"{source_type}:{source_name}",
            "target": f"{target_type}:{target_name}",
            "type": row["relation"],
        })

    return {
        "node_count": len(nodes),
        "relationship_count": len(edges),
        "nodes": nodes,
        "relationships": edges,
    }

async def fetch_pathologies(client: RelateClient):
    pathology_rows, relation_rows = await asyncio.gather(
        client.query(
            "MATCH (p:Pathology) "
            "RETURN p.name AS name, "
            "p.description AS description "
            "ORDER BY name LIMIT 100"
        ),
        client.query(
            "MATCH (p:Pathology)-[r]->(target) "
            "RETURN p.name AS pathology, "
            "type(r) AS relation, "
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
        name = row["name"]
        results[name] = {
            "name": name,
            "description": row.get("description"),
            "possible_causes": [],
            "investigation_methods": [],
            "possible_treatments": [],
        }

    for row in relation_rows:
        pathology_name = row["pathology"]
        relation = row["relation"]
        field = relation_fields.get(relation)

        if field is None or pathology_name not in results:
            continue

        target_name = row.get("target_name")
        if not target_name:
            continue

        item = {"name": target_name}
        category = row.get("target_category")

        if category:
            item["category"] = category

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

    raise HTTPException(
        status_code=404,
        detail=f"Pathologie inconnue : {pathology_name}",
    )


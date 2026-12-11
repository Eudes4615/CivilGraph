import unittest
from types import SimpleNamespace

from app.main import fetch_pathologies, knowledge_graph


class FakeRelateClient:
    def __init__(self, node_count: int, relationship_count: int):
        self.node_count = node_count
        self.relationship_count = relationship_count
        self.statements: list[str] = []

    async def query(self, statement: str):
        self.statements.append(statement)
        if "MATCH (n)" in statement:
            return [
                {
                    "labels": ["Criterion" if index == 0 else "Pathology"],
                    "properties": {
                        "name": f"Pathology {index}",
                        "description": "Test",
                        "direction": "cost",
                        "weight": 15,
                        "unit": "note sur 5",
                        "url": "https://example.org/source",
                        "organization": "Organisme",
                        "publication_date": "2025",
                    },
                }
                for index in range(self.node_count)
            ]
        if "MATCH (source)-[r]->(target)" in statement:
            return [
                {
                    "source_labels": ["Pathology"],
                    "source_properties": {"name": "Pathology 0"},
                    "relation": "MAY_BE_ASSOCIATED_WITH",
                    "relationship_properties": {
                        "score": index + 1,
                        "scope": "Béton de pont",
                        "limitation": "Fissure non mobile seulement",
                        "evidence_title": "Guide technique",
                        "evidence_organization": "Organisme",
                        "evidence_url": "https://example.org/guide",
                        "evidence_source": "Référence 1",
                        "evidence_status": "documented_contextual",
                    },
                    "target_labels": ["Cause"],
                    "target_properties": {"name": f"Cause {index}"},
                }
                for index in range(self.relationship_count)
            ]
        raise AssertionError(f"Unexpected Relate query: {statement}")


def fake_request(client: FakeRelateClient):
    return SimpleNamespace(
        app=SimpleNamespace(
            state=SimpleNamespace(relate_client=client),
        )
    )


class KnowledgeGraphEndpointTests(unittest.IsolatedAsyncioTestCase):
    async def test_reports_truncation_when_limits_are_exceeded(self):
        client = FakeRelateClient(node_count=501, relationship_count=1001)

        result = await knowledge_graph(fake_request(client))

        self.assertEqual(len(result["nodes"]), 500)
        self.assertEqual(len(result["relationships"]), 1000)
        self.assertEqual(result["truncated"], {"nodes": True, "relationships": True})
        self.assertEqual(result["limits"], {"nodes": 500, "relationships": 1000})
        self.assertIn("LIMIT 501", client.statements[0])
        self.assertIn("LIMIT 1001", client.statements[1])

    async def test_exposes_mcda_fields_and_documentation_metadata(self):
        client = FakeRelateClient(node_count=12, relationship_count=18)

        result = await knowledge_graph(fake_request(client))

        self.assertEqual(len(result["nodes"]), 12)
        self.assertEqual(len(result["relationships"]), 18)
        self.assertEqual(result["nodes"][0]["weight"], 15)
        self.assertEqual(result["nodes"][0]["direction"], "cost")
        self.assertEqual(result["nodes"][0]["unit"], "note sur 5")
        self.assertEqual(result["nodes"][0]["url"], "https://example.org/source")
        self.assertEqual(result["nodes"][0]["organization"], "Organisme")
        self.assertEqual(result["relationships"][0]["score"], 1)
        self.assertEqual(result["relationships"][0]["scope"], "Béton de pont")
        self.assertEqual(
            result["relationships"][0]["evidence_url"],
            "https://example.org/guide",
        )
        self.assertEqual(result["truncated"], {"nodes": False, "relationships": False})

    async def test_reports_each_truncation_dimension_independently(self):
        client = FakeRelateClient(node_count=501, relationship_count=4)

        result = await knowledge_graph(fake_request(client))

        self.assertEqual(result["truncated"], {"nodes": True, "relationships": False})


class PathologyEvidenceEndpointTests(unittest.IsolatedAsyncioTestCase):
    async def test_returns_repair_scope_and_citation_metadata(self):
        class Client:
            async def query(self, statement: str):
                if "p.repair_evidence_status AS repair_evidence_status" in statement:
                    return [{
                        "name": "Fissuration",
                        "description": "Test",
                        "repair_evidence_status": "documented_contextual",
                    }]
                return [{
                    "pathology": "Fissuration",
                    "relation": "POSSIBLE_TREATMENT",
                    "relation_properties": {
                        "scope": "Pont en béton",
                        "limitation": "Fissure non mobile",
                        "evidence_title": "Guide technique",
                        "evidence_organization": "FHWA",
                        "evidence_url": "https://example.org/guide",
                    },
                    "target_name": "Injection époxy",
                    "target_category": None,
                }]

        result = await fetch_pathologies(Client())

        self.assertEqual(result[0]["repair_evidence_status"], "documented_contextual")
        self.assertEqual(result[0]["possible_treatments"][0]["scope"], "Pont en béton")
        self.assertEqual(
            result[0]["possible_treatments"][0]["evidence_url"],
            "https://example.org/guide",
        )


if __name__ == "__main__":
    unittest.main()

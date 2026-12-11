import unittest
from types import SimpleNamespace

from app.main import knowledge_graph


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
                    "relationship_properties": {"score": index + 1},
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
        self.assertEqual(
            result["truncated"],
            {"nodes": True, "relationships": True},
        )
        self.assertEqual(
            result["limits"],
            {"nodes": 500, "relationships": 1000},
        )
        self.assertIn("LIMIT 501", client.statements[0])
        self.assertIn("LIMIT 1001", client.statements[1])

    async def test_does_not_report_truncation_below_limits(self):
        client = FakeRelateClient(node_count=12, relationship_count=18)

        result = await knowledge_graph(fake_request(client))

        self.assertEqual(len(result["nodes"]), 12)
        self.assertEqual(len(result["relationships"]), 18)
        self.assertEqual(result["nodes"][0]["weight"], 15)
        self.assertEqual(result["nodes"][0]["direction"], "cost")
        self.assertEqual(result["nodes"][0]["unit"], "note sur 5")
        self.assertEqual(result["relationships"][0]["score"], 1)
        self.assertEqual(
            result["truncated"],
            {"nodes": False, "relationships": False},
        )

    async def test_reports_each_truncation_dimension_independently(self):
        client = FakeRelateClient(node_count=501, relationship_count=4)

        result = await knowledge_graph(fake_request(client))

        self.assertEqual(
            result["truncated"],
            {"nodes": True, "relationships": False},
        )


if __name__ == "__main__":
    unittest.main()

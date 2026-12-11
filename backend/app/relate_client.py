import os
from pathlib import Path
from urllib.parse import quote, urlparse

import httpx

class RelateError(RuntimeError):
    """Erreur de communication avec Relate."""

class RelateClient:
    def __init__(
        self,
        url: str,
        namespace: str,
        username: str,
        password: str,
    ):
        parsed_url = urlparse(url)
        if parsed_url.scheme not in {"http", "https"} or not parsed_url.netloc:
            raise RelateError("RELATE_URL doit être une URL HTTP(S) valide.")
        if not namespace or any(char.isspace() for char in namespace):
            raise RelateError("RELATE_NAMESPACE est invalide.")
        self.namespace = namespace
        self.http = httpx.AsyncClient(
            base_url=url.rstrip("/"),
            auth=(username, password),
            timeout=httpx.Timeout(20.0),
            headers={"Accept": "application/json"},
        )

    @classmethod
    def from_environment(cls):
        url = os.getenv("RELATE_URL", "http://127.0.0.1:7474")
        namespace = os.getenv("RELATE_NAMESPACE", "neo4j")
        auth_file_value = os.getenv("RELATE_AUTH_FILE")

        if not auth_file_value:
            raise RelateError("RELATE_AUTH_FILE n'est pas configure.")

        auth_file = Path(auth_file_value)

        if not auth_file.is_file():
            raise RelateError(
                f"Fichier d'authentification introuvable : {auth_file}"
            )

        credential = auth_file.read_text(encoding="utf-8-sig").strip()
        username, separator, password = credential.partition(":")

        if not separator or not username or not password:
            raise RelateError("Format du fichier d'authentification invalide.")

        return cls(url, namespace, username, password)

    async def query(self, statement: str, parameters: dict | None = None):
        endpoint = (
            f"/db/{quote(self.namespace, safe='')}/query/v2"
        )

        try:
            response = await self.http.post(
                endpoint,
                json={
                    "statement": statement,
                    "parameters": parameters or {},
                },
            )
        except httpx.HTTPError as exc:
            raise RelateError(
                f"Impossible de joindre Relate : {exc}"
            ) from exc

        if response.is_error:
            raise RelateError(
                f"Relate HTTP {response.status_code} : "
                f"{response.text[:1200]}"
            )

        try:
            payload = response.json()
            data = payload["data"]
            fields = data["fields"]
            values = data["values"]
        except (ValueError, KeyError, TypeError) as exc:
            raise RelateError(
                "Format de reponse Relate inattendu."
            ) from exc

        if not isinstance(fields, list) or not isinstance(values, list):
            raise RelateError("Structure des resultats Relate invalide.")

        if not all(isinstance(field, str) for field in fields):
            raise RelateError("Champs Relate invalides.")

        if any(not isinstance(row, list) or len(row) != len(fields) for row in values):
            raise RelateError("Lignes Relate invalides.")

        return [
            dict(zip(fields, row))
            for row in values
        ]

    async def close(self):
        await self.http.aclose()

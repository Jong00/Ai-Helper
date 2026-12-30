import httpx

from os import getenv
OLLAMA_URL = getenv("OLLAMA_URL", "http://localhost:11434")
EMBED_MODEL = "bge-m3"


def embed_texts(texts: list[str]) -> list[list[float]]:

    response = httpx.post(
        f"{OLLAMA_URL}/api/embed",
        json={
            "model": EMBED_MODEL,
            "input": texts
        },
        timeout=120.0
    )

    response.raise_for_status()

    return response.json()["embeddings"]

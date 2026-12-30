from pathlib import Path
from os import getenv

import chromadb

from rag.embedding import embed_texts


BASE_DIR = Path(__file__).resolve().parents[1]
CHROMA_DIR = BASE_DIR / "data" / "chroma"

# 검색 설정
TOP_K = 3
MAX_DISTANCE = float(getenv("RAG_MAX_DISTANCE", "1.0"))


def retrieve_documents(question: str, top_k: int = TOP_K):

    client = chromadb.PersistentClient(
        path=str(CHROMA_DIR)
    )

    collection = client.get_or_create_collection(
        name="company_documents",
        embedding_function=None
    )

    if collection.count() == 0:
        return []

    query_embedding = embed_texts([question])[0]

    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=min(top_k, collection.count()),
        include=["documents", "metadatas", "distances"]
    )

    documents = []

    for text, metadata, distance in zip(
        results["documents"][0],
        results["metadatas"][0],
        results["distances"][0]
    ):

        # 관련성이 낮은 문서는 제외
        if distance > MAX_DISTANCE:
            continue

        documents.append({
            "text": text,
            "source": metadata["source"],
            "page": metadata["page"],
            "distance": distance
        })

    # 유사도가 높은 순서로 정렬
    documents.sort(key=lambda doc: doc["distance"])

    return documents


if __name__ == "__main__":

    question = input("질문을 입력하세요: ")

    results = retrieve_documents(question)

    for i, doc in enumerate(results, 1):

        print(f"\n[Search Result {i}]")
        print(f"Source: {doc['source']}")
        print(f"Page: {doc['page']}")
        print(f"Distance: {doc['distance']:.4f}")
        print(f"Content: {doc['text']}")

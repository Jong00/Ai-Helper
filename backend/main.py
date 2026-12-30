from os import getenv

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

import httpx

from rag.retriever import retrieve_documents
from agents.assistant import run_agent
from routers.documents import router as documents_router

from prompts.system import (
    CHAT_PROMPT,
    RAG_PROMPT,
    TITLE_PROMPT
)


app = FastAPI(title="AI Helper")

# 모델 실행 환경
OLLAMA_URL = getenv(
    "OLLAMA_URL",
    "http://localhost:11434"
)

MODEL_NAME = getenv(
    "OLLAMA_MODEL",
    "qwen3:4b"
)

CHAT_TIMEOUT = float(
    getenv("CHAT_TIMEOUT", "300")
)

TITLE_TIMEOUT = 180.0

CHAT_OPTIONS = {
    "num_predict": 2048
}

# 요청 데이터
class ChatRequest(BaseModel):
    message: str


# 서버 상태 확인
@app.get("/")
def health():
    return {"status": "running"}

# 일반 AI 채팅
@app.post("/chat")
async def chat(request: ChatRequest):

    try:

        async with httpx.AsyncClient(
            timeout=CHAT_TIMEOUT
        ) as client:

            response = await client.post(
                f"{OLLAMA_URL}/api/chat",
                json={
                    "model": MODEL_NAME,
                    "messages": [
                        {
                            "role": "system",
                            "content": CHAT_PROMPT
                        },
                        {
                            "role": "user",
                            "content": request.message
                        }
                    ],
                    "stream": False,
                    "options": CHAT_OPTIONS
                }
            )

            response.raise_for_status()

            result = response.json()

        return {
            "answer": result["message"]["content"]
        }

    except httpx.TimeoutException:

        raise HTTPException(
            status_code=504,
            detail="AI 답변 생성 시간이 초과되었습니다."
        )

    except httpx.HTTPError:

        raise HTTPException(
            status_code=502,
            detail="AI 모델 서버 연결에 실패했습니다."
        )

# 대화 제목 생성
@app.post("/chat/title")
async def chat_title(request: ChatRequest):

    fallback = (
        " ".join(request.message.split())[:20]
        or "새 대화"
    )

    try:

        async with httpx.AsyncClient(
            timeout=TITLE_TIMEOUT
        ) as client:

            response = await client.post(
                f"{OLLAMA_URL}/api/chat",
                json={
                    "model": MODEL_NAME,
                    "messages": [
                        {
                            "role": "system",
                            "content": TITLE_PROMPT
                        },
                        {
                            "role": "user",
                            "content": request.message
                        }
                    ],
                    "stream": False,
                    "options": {
                        "num_predict": 1024
                    }
                }
            )

            response.raise_for_status()

            result = response.json()

        title = result["message"]["content"].strip()

        if title:
            title = title.splitlines()[0]
            title = title.strip(' "\'`')[:20]

        return {
            "title": title or fallback
        }

    except (httpx.HTTPError, ValueError, KeyError, TypeError):

        return {
            "title": fallback
        }

# RAG 기반 채팅
@app.post("/rag/chat")
def rag_chat(request: ChatRequest):

    try:

        documents = retrieve_documents(
            request.message
        )

        if not documents:

            return {
                "answer": "등록된 문서에서 관련 정보를 찾을 수 없습니다.",
                "sources": []
            }

        context = "\n\n".join(
            f"[문서: {doc['source']}, "
            f"페이지: {doc['page']}]\n"
            f"{doc['text']}"
            for doc in documents
        )

        response = httpx.post(
            f"{OLLAMA_URL}/api/chat",
            json={
                "model": MODEL_NAME,
                "messages": [
                    {
                        "role": "system",
                        "content": RAG_PROMPT
                    },
                    {
                        "role": "user",
                        "content": (
                            f"참고 문서:\n{context}\n\n"
                            f"질문: {request.message}"
                        )
                    }
                ],
                "stream": False,
                "options": CHAT_OPTIONS
            },
            timeout=CHAT_TIMEOUT
        )

        response.raise_for_status()

        result = response.json()

        sources = []
        seen = set()

        for doc in documents:

            key = (doc["source"], doc["page"])

            if key in seen:
                continue

            seen.add(key)

            sources.append({
                "file": doc["source"],
                "page": doc["page"],
                "distance": doc["distance"]
            })

        return {
            "answer": result["message"]["content"],
            "sources": sources
        }

    except httpx.TimeoutException:

        raise HTTPException(
            status_code=504,
            detail="문서 검색 또는 AI 답변 생성 시간이 초과되었습니다."
        )

    except httpx.HTTPError:

        raise HTTPException(
            status_code=502,
            detail="AI 모델 서버 연결에 실패했습니다."
        )

# AI Agent
@app.post("/agent/chat")
def agent_chat(request: ChatRequest):

    try:

        return run_agent(request.message)

    except httpx.TimeoutException:

        raise HTTPException(
            status_code=504,
            detail="AI Agent 실행 시간이 초과되었습니다."
        )

    except httpx.HTTPError:

        raise HTTPException(
            status_code=502,
            detail="AI 모델 서버 연결에 실패했습니다."
        )

# 문서 관리 API
app.include_router(documents_router)

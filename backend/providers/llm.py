import os
import httpx


LLM_PROVIDER = os.getenv("LLM_PROVIDER", "ollama")

LLM_BASE_URL = os.getenv(
    "LLM_BASE_URL",
    os.getenv("OLLAMA_URL", "http://localhost:11434").rstrip("/") + "/v1"
)

LLM_MODEL = os.getenv(
    "LLM_MODEL",
    "qwen3:4b"
)

LLM_API_KEY = os.getenv("LLM_API_KEY", "")


def generate_answer(messages: list[dict]) -> str:

    headers = {}

    if LLM_API_KEY:
        headers["Authorization"] = f"Bearer {LLM_API_KEY}"

    response = httpx.post(
        f"{LLM_BASE_URL.rstrip('/')}/chat/completions",
        headers=headers,
        json={
            "model": LLM_MODEL,
            "messages": messages,
            "stream": False
        },
        timeout=120.0
    )

    response.raise_for_status()

    result = response.json()

    return result["choices"][0]["message"]["content"]


if __name__ == "__main__":

    question = input("질문을 입력하세요: ")

    messages = [
        {
            "role": "system",
            "content": "한국어로 답변하세요."
        },
        {
            "role": "user",
            "content": question
        }
    ]

    print(f"Provider: {LLM_PROVIDER}")
    print(f"Model: {LLM_MODEL}")
    print(f"Answer: {generate_answer(messages)}")

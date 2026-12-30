from pathlib import Path

import chromadb
from pypdf import PdfReader

from rag.embedding import embed_texts


BASE_DIR = Path(__file__).resolve().parents[1]
DOCUMENT_DIR = BASE_DIR / "data" / "documents"
CHROMA_DIR = BASE_DIR / "data" / "chroma"

CHUNK_SIZE = 500
CHUNK_OVERLAP = 80


def split_text(text: str):

    text = " ".join(text.split())
    chunks = []

    start = 0

    while start < len(text):

        end = start + CHUNK_SIZE
        chunks.append(text[start:end])

        if end >= len(text):
            break

        start = end - CHUNK_OVERLAP

    return chunks


def ingest_documents():

    client = chromadb.PersistentClient(
        path=str(CHROMA_DIR)
    )

    collection = client.get_or_create_collection(
        name="company_documents",
        embedding_function=None
    )

    for pdf_path in sorted(DOCUMENT_DIR.glob("*.pdf")):

        print(f"[PDF] Processing: {pdf_path.name}")

        reader = PdfReader(pdf_path)

        for page_number, page in enumerate(reader.pages, 1):

            text = page.extract_text() or ""

            if not text.strip():
                continue

            chunks = split_text(text)

            embeddings = embed_texts(chunks)

            collection.upsert(
                ids=[
                    f"{pdf_path.name}_{page_number}_{i}"
                    for i in range(len(chunks))
                ],
                documents=chunks,
                embeddings=embeddings,
                metadatas=[
                    {
                        "source": pdf_path.name,
                        "page": page_number,
                        "chunk": i
                    }
                    for i in range(len(chunks))
                ]
            )

            print(
                f"  Page {page_number}: "
                f"{len(chunks)} chunks saved"
            )

    print(f"Total chunks: {collection.count()}")


if __name__ == "__main__":
    ingest_documents()

from pathlib import Path
from io import BytesIO

import chromadb

from fastapi import APIRouter, UploadFile, File, HTTPException
from pypdf import PdfReader

from rag.embedding import embed_texts
from rag.ingest import split_text


router = APIRouter(
    prefix="/documents",
    tags=["Documents"]
)

BASE_DIR = Path(__file__).resolve().parents[1]
DOCUMENT_DIR = BASE_DIR / "data" / "documents"
CHROMA_DIR = BASE_DIR / "data" / "chroma"

DOCUMENT_DIR.mkdir(parents=True, exist_ok=True)

MAX_SIZE = 20 * 1024 * 1024


@router.get("")
def list_documents():

    return [
        {
            "filename": path.name,
            "size": path.stat().st_size
        }
        for path in sorted(DOCUMENT_DIR.iterdir())
        if path.is_file() and path.suffix.lower() == ".pdf"
    ]


@router.post("/upload")
def upload_document(file: UploadFile = File(...)):

    filename = Path(
        (file.filename or "").replace("\\", "/")
    ).name

    if not filename.lower().endswith(".pdf"):
        raise HTTPException(400, "PDF files only")

    file_path = DOCUMENT_DIR / filename

    if file_path.exists():
        raise HTTPException(409, "File already exists")

    content = file.file.read(MAX_SIZE + 1)

    if len(content) > MAX_SIZE:
        raise HTTPException(413, "File exceeds 20MB")

    if not content.startswith(b"%PDF-"):
        raise HTTPException(400, "Invalid PDF file")

    chunks = []
    metadatas = []
    ids = []

    try:
        reader = PdfReader(BytesIO(content))
        page_count = len(reader.pages)

        for page_number, page in enumerate(reader.pages, start=1):

            text = page.extract_text() or ""

            for index, chunk in enumerate(split_text(text)):

                if not chunk.strip():
                    continue

                chunks.append(chunk)

                metadatas.append({
                    "source": filename,
                    "page": page_number,
                    "chunk": index
                })

                ids.append(
                    f"{filename}_{page_number}_{index}"
                )

    except Exception:
        raise HTTPException(400, "Cannot read PDF")

    if not chunks:
        raise HTTPException(400, "No text found in PDF")

    try:
        embeddings = embed_texts(chunks)

        client = chromadb.PersistentClient(
            path=str(CHROMA_DIR)
        )

        collection = client.get_or_create_collection(
            name="company_documents",
            embedding_function=None
        )

        with file_path.open("xb") as output:
            output.write(content)

        try:
            collection.upsert(
                ids=ids,
                documents=chunks,
                embeddings=embeddings,
                metadatas=metadatas
            )
        except Exception:
            file_path.unlink(missing_ok=True)
            raise

    except FileExistsError:
        raise HTTPException(409, "File already exists")

    except Exception:
        raise HTTPException(500, "Document indexing failed")

    return {
        "status": "success",
        "filename": filename,
        "pages": page_count,
        "chunks": len(chunks)
    }

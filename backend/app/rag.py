import math
import re
from collections import Counter
from typing import Dict, List, Optional, Tuple

import httpx
import numpy as np
from pypdf import PdfReader
from sqlalchemy.orm import Session

from .config import GEMINI_API_KEY, LLM_PROVIDER, OPENAI_API_KEY, OPENAI_BASE_URL
from .models import DocumentChunk, KnowledgeDocument

STOPWORDS = {
    "the", "a", "an", "is", "are", "was", "were", "in", "on", "at", "to", "for",
    "of", "and", "or", "with", "by", "from", "as", "it", "this", "that", "be",
    "can", "will", "how", "what", "why", "when", "where", "which", "who", "do",
    "does", "i", "my", "you", "your", "we", "our", "they", "their", "about",
}


def tokenize(text: str) -> List[str]:
    words = re.findall(r"[a-z0-9_]+", text.lower())
    return [w for w in words if w not in STOPWORDS and len(w) > 1]


def chunk_text(text: str, chunk_size: int = 700, overlap: int = 120) -> List[str]:
    cleaned = re.sub(r"\n{3,}", "\n\n", text.strip())
    if not cleaned:
        return []
    if len(cleaned) <= chunk_size:
        return [cleaned]
    chunks: List[str] = []
    start = 0
    while start < len(cleaned):
        end = min(start + chunk_size, len(cleaned))
        if end < len(cleaned):
            split_pos = cleaned.rfind(" ", start + int(chunk_size * 0.6), end)
            if split_pos > start:
                end = split_pos
        piece = cleaned[start:end].strip()
        if piece:
            chunks.append(piece)
        if end >= len(cleaned):
            break
        start = max(end - overlap, start + 1)
    return chunks


def extract_text_from_bytes(filename: str, raw_bytes: bytes) -> str:
    lower = filename.lower()
    if lower.endswith(".pdf"):
        import io
        reader = PdfReader(io.BytesIO(raw_bytes))
        pages = [page.extract_text() or "" for page in reader.pages]
        return "\n\n".join(pages).strip()
    return raw_bytes.decode("utf-8", errors="ignore").strip()


async def compute_embedding(text: str) -> Optional[List[float]]:
    provider = _active_embedding_provider()
    if not provider:
        return None
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            if provider == "gemini":
                url = f"https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key={GEMINI_API_KEY}"
                resp = await client.post(url, json={"content": {"parts": [{"text": text[:4000]}]}})
                if resp.status_code == 200:
                    data = resp.json()
                    return data.get("embedding", {}).get("values")
            elif provider == "openai":
                url = f"{OPENAI_BASE_URL}/embeddings"
                resp = await client.post(
                    url,
                    headers={"Authorization": f"Bearer {OPENAI_API_KEY}"},
                    json={"model": "text-embedding-3-small", "input": text[:4000]},
                )
                if resp.status_code == 200:
                    data = resp.json()
                    return data["data"][0]["embedding"]
    except Exception:
        return None
    return None


def _active_embedding_provider() -> Optional[str]:
    if LLM_PROVIDER == "gemini" and GEMINI_API_KEY:
        return "gemini"
    if LLM_PROVIDER == "openai" and OPENAI_API_KEY:
        return "openai"
    if LLM_PROVIDER == "auto":
        if GEMINI_API_KEY:
            return "gemini"
        if OPENAI_API_KEY:
            return "openai"
    return None


async def index_document(db: Session, doc: KnowledgeDocument) -> int:
    db.query(DocumentChunk).filter(DocumentChunk.document_id == doc.id).delete()
    pieces = chunk_text(doc.content)
    for idx, piece in enumerate(pieces):
        tokens = dict(Counter(tokenize(piece)))
        embedding = await compute_embedding(piece)
        chunk = DocumentChunk(
            document_id=doc.id,
            chunk_index=idx,
            content=piece,
            embedding_json=embedding,
            tokens_json=tokens,
        )
        db.add(chunk)
    db.commit()
    return len(pieces)


def _cosine_vectors(a: List[float], b: List[float]) -> float:
    va = np.array(a, dtype=np.float32)
    vb = np.array(b, dtype=np.float32)
    denom = float(np.linalg.norm(va) * np.linalg.norm(vb))
    if denom == 0.0:
        return 0.0
    return float(np.dot(va, vb) / denom)


def _tfidf_cosine(query_tokens: List[str], chunk_tokens: Dict[str, int], idf: Dict[str, float]) -> float:
    if not query_tokens or not chunk_tokens:
        return 0.0
    q_counts = Counter(query_tokens)
    q_vec = {t: c * idf.get(t, 1.0) for t, c in q_counts.items()}
    c_vec = {t: c * idf.get(t, 1.0) for t, c in chunk_tokens.items()}
    dot = sum(q_vec[t] * c_vec.get(t, 0.0) for t in q_vec)
    norm_q = math.sqrt(sum(v * v for v in q_vec.values()))
    norm_c = math.sqrt(sum(v * v for v in c_vec.values()))
    if norm_q == 0.0 or norm_c == 0.0:
        return 0.0
    return dot / (norm_q * norm_c)


async def retrieve_verified_context(
    db: Session,
    query: str,
    module_tag: Optional[str] = None,
    top_k: int = 5,
    include_demo: bool = False,
) -> List[Dict]:
    statuses = ["verified"]
    docs_query = db.query(KnowledgeDocument).filter(KnowledgeDocument.status.in_(statuses))
    if not include_demo:
        docs_query = docs_query.filter(KnowledgeDocument.is_demo == False)  # noqa: E712
    docs = docs_query.all()
    if not docs:
        return []

    doc_map = {d.id: d for d in docs}
    chunks = db.query(DocumentChunk).filter(DocumentChunk.document_id.in_(list(doc_map.keys()))).all()
    if not chunks:
        return []

    # Build IDF across verified chunks
    df = Counter()
    for ch in chunks:
        for term in (ch.tokens_json or {}).keys():
            df[term] += 1
    total_chunks = max(len(chunks), 1)
    idf = {term: math.log((1 + total_chunks) / (1 + count)) + 1.0 for term, count in df.items()}

    q_tokens = tokenize(query)
    q_embedding = await compute_embedding(query)

    scored: List[Tuple[float, DocumentChunk, KnowledgeDocument]] = []
    for ch in chunks:
        doc = doc_map[ch.document_id]
        lexical = _tfidf_cosine(q_tokens, ch.tokens_json or {}, idf)
        semantic = 0.0
        if q_embedding and ch.embedding_json and len(q_embedding) == len(ch.embedding_json):
            semantic = _cosine_vectors(q_embedding, ch.embedding_json)
        score = (0.65 * semantic + 0.35 * lexical) if semantic > 0 else lexical
        if module_tag and module_tag != "general" and doc.module_tag == module_tag:
            score += 0.12
        if score > 0.05:
            scored.append((score, ch, doc))

    scored.sort(key=lambda item: item[0], reverse=True)
    results = []
    for score, ch, doc in scored[:top_k]:
        results.append(
            {
                "document_id": doc.id,
                "title": doc.title,
                "module_tag": doc.module_tag,
                "source_label": doc.source_label,
                "is_demo": doc.is_demo,
                "score": round(score, 4),
                "excerpt": ch.content,
            }
        )
    return results

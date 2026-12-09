import os
import secrets
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

APP_ENV = os.getenv("APP_ENV", "development").strip().lower()


def load_secret_key(env_name: str = APP_ENV, raw_secret: str = os.getenv("SECRET_KEY", "").strip()) -> str:
    """Require an explicit SECRET_KEY from environment in production; never fall back to a static default."""
    if env_name == "production":
        if not raw_secret or raw_secret == "replace-with-long-random-secret" or len(raw_secret) < 32:
            raise RuntimeError(
                "SECRET_KEY environment variable (>= 32 characters) must be set when APP_ENV=production."
            )
        return raw_secret
    return raw_secret if raw_secret else secrets.token_urlsafe(48)


SECRET_KEY = load_secret_key()
ALLOW_DEMO_LOGIN = (APP_ENV != "production") and (os.getenv("ALLOW_DEMO_LOGIN", "true").strip().lower() == "true")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "720"))

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    f"sqlite:///{BASE_DIR / 'campusiq.db'}",
)

# AI Configuration (kept strictly on backend; never exposed to frontend)
LLM_PROVIDER = os.getenv("LLM_PROVIDER", "auto").lower()  # auto | gemini | openai
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "").strip()
OPENAI_BASE_URL = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")

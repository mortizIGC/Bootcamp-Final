"""Django settings of the MedLog AI backend. Secrets come from the .env file."""
import os
from pathlib import Path

import dj_database_url
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

SECRET_KEY = os.getenv("SECRET_KEY", "dev-only-secret-key")
DEBUG = os.getenv("DEBUG", "True").lower() == "true"
ALLOWED_HOSTS = os.getenv("ALLOWED_HOSTS", "localhost,127.0.0.1,.onrender.com").split(",")

INSTALLED_APPS = [
    "django.contrib.contenttypes",
    "django.contrib.auth",
    "django.contrib.staticfiles",
    "corsheaders",
    "rest_framework",
    "logbooks",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",  # must be first: lets the React app call the API
    "django.middleware.security.SecurityMiddleware",
    "django.middleware.common.CommonMiddleware",
]

ROOT_URLCONF = "medlog.urls"
WSGI_APPLICATION = "medlog.wsgi.application"

# Neon PostgreSQL from DATABASE_URL; a local SQLite file if it is not set
DATABASES = {
    "default": dj_database_url.config(
        default=f"sqlite:///{BASE_DIR / 'medlog.sqlite3'}",
        conn_max_age=600,
        conn_health_checks=True,
    )
}

# React frontend URLs allowed by CORS
CORS_ALLOWED_ORIGINS = [
    o.strip().rstrip("/") for o in os.getenv("FRONTEND_ORIGINS", "http://localhost:5173,http://localhost:4173").split(",") if o.strip()
]

# Django REST Framework: JSON only, no login (public demo)
REST_FRAMEWORK = {
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_AUTHENTICATION_CLASSES": [],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.AllowAny"],
    "UNAUTHENTICATED_USER": None,
    "EXCEPTION_HANDLER": "logbooks.views.exception_handler",
}

# Gemini API
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODELS = [m.strip() for m in os.getenv("GEMINI_MODELS", "gemini-3.7-flash,gemini-3.8-flash,gemini-3.5-flash-lite").split(",") if m.strip()]
MAX_FILE_MB = 10

# static files (Vercel runs collectstatic; this API has none of its own)
STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_TZ = True
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

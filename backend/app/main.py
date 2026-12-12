"""WIT-Gate FastAPI application entrypoint."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routers import admin, auth, canary, proxy

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    description="AI Defense Reverse Proxy & Active Honeypot compatible with OpenAI SDK",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(proxy.router)
app.include_router(canary.router)
app.include_router(admin.router)
app.include_router(auth.router)


@app.get("/", tags=["system"])
async def root() -> dict:
    """Return service landing metadata for the WIT-Gate API Gateway."""
    return {
        "service": settings.app_name,
        "status": "online",
        "docs": "/docs",
        "health": "/health",
        "proxy_endpoint": "/v1/chat/completions",
    }


@app.get("/health", tags=["system"])
async def health_check() -> dict:
    """Return service health and configuration readiness status."""
    return {
        "status": "ok",
        "service": settings.app_name,
        "environment": settings.app_env,
        "integrations": {
            "supabase_configured": bool(settings.supabase_url and settings.supabase_service_role_key),
            "redis_configured": bool(settings.upstash_redis_rest_url and settings.upstash_redis_rest_token),
            "gemini_configured": bool(settings.gemini_api_key),
            "fernet_configured": bool(settings.fernet_key),
        },
    }

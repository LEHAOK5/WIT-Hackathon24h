"""WIT-Gate FastAPI application entrypoint."""

from fastapi import FastAPI, Request
from fastapi.responses import Response
from starlette.middleware.base import BaseHTTPMiddleware

from app.config import get_settings
from app.routers import admin, canary, proxy

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    description="AI Defense Reverse Proxy & Active Honeypot compatible with OpenAI SDK",
    version="0.1.0",
)


class PathAwareCORSMiddleware(BaseHTTPMiddleware):
    """Restrict `/admin/*` to configured frontend origins; keep proxy/canary routes open."""

    async def dispatch(self, request: Request, call_next):
        origin = request.headers.get("origin")
        is_admin = request.url.path.startswith("/admin")
        allowed_origins = settings.cors_origins_list

        if is_admin:
            allow_origin = origin if origin and origin in allowed_origins else None
        else:
            allow_origin = "*"

        if request.method == "OPTIONS":
            headers = {
                "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
                "Access-Control-Allow-Headers": request.headers.get(
                    "access-control-request-headers", "Authorization, Content-Type, X-Session-Id"
                ),
                "Access-Control-Max-Age": "600",
            }
            if allow_origin:
                headers["Access-Control-Allow-Origin"] = allow_origin
                if is_admin:
                    headers["Access-Control-Allow-Credentials"] = "true"
            return Response(status_code=204, headers=headers)

        response = await call_next(request)
        if allow_origin:
            response.headers["Access-Control-Allow-Origin"] = allow_origin
            if is_admin:
                response.headers["Access-Control-Allow-Credentials"] = "true"
        return response


app.add_middleware(PathAwareCORSMiddleware)

app.include_router(proxy.router)
app.include_router(canary.router)
app.include_router(admin.router)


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
            "telegram_configured": bool(settings.telegram_bot_token and settings.telegram_chat_id),
        },
    }

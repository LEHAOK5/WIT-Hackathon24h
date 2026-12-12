"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings for the WIT-Gate backend."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "WIT-Gate"
    app_env: str = "development"
    debug: bool = False
    cors_origins: str = "http://localhost:3000"
    public_base_url: str = "http://localhost:8000"

    # Security
    fernet_key: str = ""

    # Supabase
    supabase_url: str = ""
    supabase_service_role_key: str = ""

    # Upstash Redis (REST)
    upstash_redis_rest_url: str = ""
    upstash_redis_rest_token: str = ""
    trap_session_ttl_seconds: int = 86400

    # Google Gemini
    gemini_api_key: str = ""

    # Telegram Bot Alerts (optional; falls back cleanly if unset)
    telegram_bot_token: str = ""
    telegram_chat_id: str = ""

    # Platform Developer Super Admin
    platform_admin_password: str = "WITGateAdmin@2026"
    admin_jwt_secret: str = ""

    @property
    def cors_origins_list(self) -> list[str]:
        """Parse comma-separated CORS origins into a clean list."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()

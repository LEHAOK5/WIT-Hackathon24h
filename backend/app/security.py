"""Cryptographic helpers for API keys and upstream secret encryption."""

import hashlib
import secrets
from cryptography.fernet import Fernet, InvalidToken

from app.config import get_settings

WIT_API_KEY_PREFIX = "wit-live-"


def _get_fernet() -> Fernet:
    """Instantiate a Fernet cipher from the configured FERNET_KEY."""
    settings = get_settings()
    if not settings.fernet_key:
        raise RuntimeError("FERNET_KEY must be configured for secret encryption.")
    try:
        return Fernet(settings.fernet_key.encode("utf-8"))
    except (ValueError, TypeError) as exc:
        raise RuntimeError("FERNET_KEY is invalid; expected a 32-byte url-safe base64 key.") from exc


def encrypt_secret(plaintext: str) -> str:
    """Encrypt an upstream API key using Fernet (AES-256)."""
    if not plaintext:
        raise ValueError("Cannot encrypt an empty secret.")
    token = _get_fernet().encrypt(plaintext.encode("utf-8"))
    return token.decode("utf-8")


def decrypt_secret(ciphertext: str) -> str:
    """Decrypt a Fernet-encrypted upstream API key."""
    if not ciphertext:
        raise ValueError("Cannot decrypt an empty ciphertext.")
    try:
        plaintext = _get_fernet().decrypt(ciphertext.encode("utf-8"))
        return plaintext.decode("utf-8")
    except InvalidToken as exc:
        raise ValueError("Failed to decrypt secret: invalid token or key.") from exc


def is_valid_wit_api_key_format(api_key: str) -> bool:
    """Validate that an API key uses the required `wit-live-` prefix."""
    return bool(api_key) and api_key.startswith(WIT_API_KEY_PREFIX) and len(api_key) > len(WIT_API_KEY_PREFIX)


def hash_wit_api_key(api_key: str) -> str:
    """Return the SHA-256 hex digest of a WIT-Gate API key."""
    return hashlib.sha256(api_key.encode("utf-8")).hexdigest()


def generate_wit_api_key() -> tuple[str, str, str]:
    """Generate a new WIT-Gate API key, returning (raw_key, sha256_hash, display_prefix)."""
    raw_key = f"{WIT_API_KEY_PREFIX}{secrets.token_urlsafe(32)}"
    key_hash = hash_wit_api_key(raw_key)
    key_prefix = raw_key[:16]
    return raw_key, key_hash, key_prefix

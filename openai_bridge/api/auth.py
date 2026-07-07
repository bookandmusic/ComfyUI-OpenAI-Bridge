from __future__ import annotations

import hmac
from typing import Any


def bearer_token(authorization: str) -> str:
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        return ""
    return token


def is_authorized(request: Any, api_key: str) -> bool:
    if not api_key:
        return True
    token = bearer_token(str(request.headers.get("Authorization") or ""))
    return bool(token) and hmac.compare_digest(token, api_key)


def authorization_error() -> dict[str, Any]:
    return {
        "error": {
            "message": "Invalid or missing API key",
            "type": "invalid_request_error",
            "param": None,
            "code": "invalid_api_key",
        }
    }

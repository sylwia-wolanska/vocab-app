import hmac
from collections.abc import Awaitable, Callable

from fastapi import Request, Response
from fastapi.responses import JSONResponse

from app.core.config import settings

ORIGIN_HEADER = "X-Origin-Verify"


async def verify_origin(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    secret = settings.origin_secret
    if secret and request.url.path != f"{settings.api_prefix}/health":
        received = request.headers.get(ORIGIN_HEADER, "")
        if not hmac.compare_digest(received.encode(), secret.encode()):
            return JSONResponse(status_code=403, content={"detail": "Forbidden"})
    return await call_next(request)

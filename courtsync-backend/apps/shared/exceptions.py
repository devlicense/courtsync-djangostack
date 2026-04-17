"""Custom exception handler — shapes errors as `{success: false, message: ...}`.

DRF's default handler returns `{"detail": "..."}` which the frontend doesn't
understand. This handler normalises to the MERN envelope.
"""

from __future__ import annotations

from rest_framework.response import Response
from rest_framework.views import exception_handler as drf_exception_handler


def envelope_exception_handler(exc, context):
    response: Response | None = drf_exception_handler(exc, context)
    if response is None:
        # Unhandled non-DRF exception — return a 500 with a generic message.
        return Response(
            {"success": False, "message": "Something went wrong"},
            status=500,
        )

    # Extract a human message out of whatever DRF gave us.
    data = response.data
    message: str
    if isinstance(data, dict):
        if "detail" in data:
            message = str(data["detail"])
        elif "message" in data:
            message = str(data["message"])
        else:
            # serializer validation errors — pick the first one for brevity
            first_key = next(iter(data), None)
            first_val = data[first_key] if first_key else "Invalid request"
            if isinstance(first_val, list) and first_val:
                message = f"{first_key}: {first_val[0]}"
            else:
                message = str(first_val)
    elif isinstance(data, list) and data:
        message = str(data[0])
    else:
        message = "Request failed"

    response.data = {"success": False, "message": message}
    return response

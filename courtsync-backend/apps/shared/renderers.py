"""Custom DRF renderer that wraps every response in the `{success, data}` envelope.

Matches the MERN shape:
  success:  {"success": true, "data": {...}}
  error:    {"success": false, "message": "..."}   (handled by exception handler)
"""

from __future__ import annotations

from rest_framework.renderers import JSONRenderer


class EnvelopeJSONRenderer(JSONRenderer):
    """Wrap raw dict/list payloads in the CourtSync response envelope.

    View code can short-circuit the envelope by returning a dict already
    shaped as `{"success": ..., "data": ...}` or `{"success": ..., "message": ...}`.
    """

    def render(self, data, accepted_media_type=None, renderer_context=None):
        if isinstance(data, dict) and "success" in data:
            return super().render(data, accepted_media_type, renderer_context)

        response = (renderer_context or {}).get("response")
        if response is not None and response.status_code >= 400:
            # Error payload — leave as-is; exception handler already shaped it.
            return super().render(data, accepted_media_type, renderer_context)

        envelope = {"success": True, "data": data}
        return super().render(envelope, accepted_media_type, renderer_context)

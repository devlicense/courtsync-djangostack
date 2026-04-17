"""Mock email sender — writes to the `MockEmail` collection."""

from __future__ import annotations


def send_email(*, to: str, subject: str, body: str, type: str, metadata: dict | None = None):
    from apps.mock.models import MockEmail  # local import avoids circular

    email = MockEmail(
        to=to,
        subject=subject,
        body=body,
        type=type,
        metadata=metadata or {},
    )
    email.save()
    print(f"Mock email sent to {to}: {subject}")
    return email

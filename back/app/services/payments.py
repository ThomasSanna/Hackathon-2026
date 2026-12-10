"""Payments received outside Klarna (cheque, transfer, cash), recorded by an organizer."""

import uuid
from datetime import UTC, datetime
from decimal import Decimal

from sqlalchemy.orm import Session

from app.models import Payment
from app.models.enums import PayableType, PaymentMethod, PaymentStatus


def record_received_payment(
    db: Session,
    *,
    organization_id: uuid.UUID,
    payable_type: PayableType,
    payable_id: uuid.UUID,
    amount: Decimal,
    method: PaymentMethod,
    reference: str | None,
) -> Payment:
    """Add a payment already received; the caller updates the paid row and commits."""
    payment = Payment(
        organization_id=organization_id,
        payable_type=payable_type,
        payable_id=payable_id,
        amount=amount,
        method=method,
        reference=reference,
        status=PaymentStatus.PAID,
        received_at=datetime.now(UTC),
    )
    db.add(payment)
    return payment

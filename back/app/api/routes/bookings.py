"""Visitor bookings handled by organizers: payment at the gate or by cheque, export."""

import uuid

from fastapi import APIRouter, Response
from sqlalchemy import select

from app.api.deps import CurrentUser, DbSession
from app.api.scope import authorized_scope
from app.core.errors import conflict
from app.models import Fair, VisitorBooking
from app.models.enums import BookingStatus, PayableType
from app.schemas.communication import BookingRead
from app.schemas.payment import ReceivedPaymentCreate
from app.services.csv_export import csv_text
from app.services.payments import record_received_payment

router = APIRouter(tags=["communication"])

_EXPORT_HEADER = ("date", "name", "email", "quantity", "amount", "status", "locale")


@router.post("/bookings/{booking_id}/payments", response_model=BookingRead)
def record_booking_payment(
    booking_id: uuid.UUID, body: ReceivedPaymentCreate, user: CurrentUser, db: DbSession
) -> VisitorBooking:
    scope = authorized_scope(db, user, VisitorBooking, booking_id)
    booking = db.get_one(VisitorBooking, booking_id)
    if booking.status == BookingStatus.CANCELLED:
        raise conflict("booking_cancelled")
    if booking.status == BookingStatus.PAID:
        raise conflict("already_paid")
    record_received_payment(
        db,
        organization_id=scope.organization_id,
        payable_type=PayableType.BOOKING,
        payable_id=booking.id,
        amount=booking.amount if body.amount is None else body.amount,
        method=body.method,
        reference=body.reference,
    )
    booking.status = BookingStatus.PAID
    db.commit()
    return booking


@router.get(
    "/fairs/{fair_id}/bookings/export",
    response_class=Response,
    responses={200: {"content": {"text/csv": {}}}},
)
def export_bookings(fair_id: uuid.UUID, user: CurrentUser, db: DbSession) -> Response:
    """Every booking of the fair as CSV; names and e-mails already erased stay empty."""
    authorized_scope(db, user, Fair, fair_id)
    bookings = db.scalars(
        select(VisitorBooking)
        .where(VisitorBooking.fair_id == fair_id)
        .order_by(VisitorBooking.created_at)
    ).all()
    content = csv_text(
        _EXPORT_HEADER,
        (
            (
                booking.created_at.date().isoformat(),
                booking.full_name,
                booking.email,
                booking.quantity,
                booking.amount,
                booking.status.value,
                booking.locale.value,
            )
            for booking in bookings
        ),
    )
    return Response(
        content,
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": 'attachment; filename="bookings.csv"',
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )

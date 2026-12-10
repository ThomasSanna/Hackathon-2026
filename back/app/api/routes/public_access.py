"""Account-free flows: public forms, then a personal expiring link sent by e-mail."""

import uuid
from datetime import UTC, datetime, timedelta
from typing import Annotated, Any

from fastapi import APIRouter, BackgroundTasks, Form, HTTPException, UploadFile, status
from pydantic import AwareDatetime
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.crud import reject_nulls
from app.api.deps import AccessToken, DbSession, PublicFormGuard
from app.api.files import check_document_type, swap_file
from app.api.routes.public_fairs import fair_ref, get_public_fair, registrations_open
from app.core.config import get_settings
from app.core.errors import conflict, field_error
from app.core.security import OpaqueToken, hash_opaque_token, new_opaque_token
from app.db.base import Entity
from app.models import (
    DocumentType,
    Exhibitor,
    ExhibitorQualityLabel,
    ExhibitorRegistration,
    Fair,
    PartnershipOffer,
    RegistrationDocument,
    Sponsor,
    Sponsorship,
    Stand,
    VisitorBooking,
)
from app.models.enums import (
    DocumentScope,
    FairStatus,
    Locale,
    RegistrationStatus,
    SponsorshipStatus,
    StandStatus,
    VisualStatus,
)
from app.schemas.public import (
    Accepted,
    AccessLinkResend,
    PublicBookingCreate,
    PublicBookingRead,
    PublicDocument,
    PublicDocumentType,
    PublicExhibitor,
    PublicExhibitorFields,
    PublicOffer,
    PublicRegistrationCreate,
    PublicRegistrationFields,
    PublicRegistrationRead,
    PublicRegistrationUpdate,
    PublicSponsorshipCreate,
    PublicSponsorshipRead,
)
from app.services.emails import LinkKind, localized, personal_link_email
from app.services.legal_ids import apply_legal_id, normalize_legal_id
from app.services.mailer import send_email
from app.services.pricing import booking_amount, booking_anonymize_after, registration_fee
from app.services.storage import DOCUMENTS, IMAGES, Folder, save_upload

router = APIRouter(prefix="/public", tags=["public"])

_EDITABLE = {RegistrationStatus.DRAFT, RegistrationStatus.INCOMPLETE}
_CLOSED = {RegistrationStatus.CONFIRMED, RegistrationStatus.REJECTED, RegistrationStatus.CANCELLED}
_RESEND_LIMIT = 5


def _issue_link(row: Any) -> OpaqueToken:
    token = new_opaque_token(timedelta(days=get_settings().access_link_ttl_days))
    row.access_token_hash = token.hash
    row.access_token_expires_at = token.expires_at
    return token


def _send_link(
    background: BackgroundTasks,
    *,
    to: str,
    kind: LinkKind,
    locale: Locale,
    fair: Fair,
    token: OpaqueToken,
) -> None:
    email = personal_link_email(
        to=to, kind=kind, locale=locale, event=localized(fair.name, locale), token=token
    )
    background.add_task(send_email, email)


def _by_token[E: Entity](db: Session, model: type[E], token: str) -> E:
    table = model.__table__
    row = db.scalars(
        select(model).where(
            table.c.access_token_hash == hash_opaque_token(token),
            table.c.access_token_expires_at > datetime.now(UTC),
        )
    ).one_or_none()
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="link_invalid_or_expired")
    return row


def _open_fair(db: Session, slug: str) -> Fair:
    """A fair taking part in public life: published and not archived."""
    fair = get_public_fair(db, slug)
    if fair.status == FairStatus.ARCHIVED:
        raise conflict("fair_closed")
    return fair


# --- Exhibitor registration ---------------------------------------------------------------


@router.post(
    "/fairs/{slug}/registrations",
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[PublicFormGuard],
)
def register_exhibitor(
    slug: str, body: PublicRegistrationCreate, db: DbSession, background: BackgroundTasks
) -> Accepted:
    if body.fax_number:
        return Accepted()
    fair = get_public_fair(db, slug)
    if not registrations_open(fair, datetime.now(UTC).date()):
        raise conflict("registrations_closed")

    exhibitor = None
    if body.legal_id and body.legal_id_type:
        # Reuse an exhibitor only when both e-mail and identifier match: the link then goes
        # to the address already on file, so nobody can read another exhibitor's record.
        exhibitor = db.scalars(
            select(Exhibitor).where(
                Exhibitor.email == body.email,
                Exhibitor.legal_id_type == body.legal_id_type,
                Exhibitor.legal_id == normalize_legal_id(body.legal_id, body.legal_id_type),
                Exhibitor.deleted_at.is_(None),
            )
        ).first()

    registration = None
    if exhibitor is not None:
        registration = db.scalars(
            select(ExhibitorRegistration).where(
                ExhibitorRegistration.exhibitor_id == exhibitor.id,
                ExhibitorRegistration.fair_id == fair.id,
            )
        ).one_or_none()
    else:
        exhibitor_fields = body.model_dump(
            include=set(PublicExhibitorFields.model_fields) | {"company_name", "email"}
        )
        exhibitor = Exhibitor(**exhibitor_fields, consent_at=datetime.now(UTC))
        apply_legal_id(exhibitor, exhibitor_fields, is_new=True)
        db.add(exhibitor)
        db.flush()
        db.add_all(
            ExhibitorQualityLabel(exhibitor_id=exhibitor.id, label=label)
            for label in dict.fromkeys(body.quality_labels)
        )

    if registration is None:
        now = datetime.now(UTC)
        registration = ExhibitorRegistration(
            **body.model_dump(include=set(PublicRegistrationFields.model_fields)),
            exhibitor_id=exhibitor.id,
            fair_id=fair.id,
            status=RegistrationStatus.SUBMITTED,
            submitted_at=now,
        )
        registration.fee_amount = registration_fee(
            db, fair.id, registration.linear_meters, registration.needs_electricity
        )
        db.add(registration)

    token = _issue_link(registration)
    db.commit()
    _send_link(
        background,
        to=body.email,
        kind=LinkKind.REGISTRATION,
        locale=body.locale,
        fair=fair,
        token=token,
    )
    return Accepted()


def _registration_view(db: Session, registration: ExhibitorRegistration) -> PublicRegistrationRead:
    fair = db.get_one(Fair, registration.fair_id)
    exhibitor = db.get_one(Exhibitor, registration.exhibitor_id)
    stand_number = None
    if registration.stand_status == StandStatus.ASSIGNED and registration.stand_id is not None:
        stand_number = db.get_one(Stand, registration.stand_id).number
    documents = db.scalars(
        select(RegistrationDocument)
        .where(RegistrationDocument.registration_id == registration.id)
        .order_by(RegistrationDocument.uploaded_at)
    ).all()
    document_types = db.scalars(
        select(DocumentType)
        .where(
            DocumentType.organization_id == fair.organization_id,
            DocumentType.applies_to == DocumentScope.EXHIBITOR,
        )
        .order_by(DocumentType.code)
    ).all()
    return PublicRegistrationRead(
        fair=fair_ref(fair),
        exhibitor=PublicExhibitor.model_validate(exhibitor),
        status=registration.status,
        editable=registration.status in _EDITABLE,
        products=registration.products,
        linear_meters=registration.linear_meters,
        needs_gazebo=registration.needs_gazebo,
        needs_electricity=registration.needs_electricity,
        electricity_voltage=registration.electricity_voltage,
        does_demonstration=registration.does_demonstration,
        demonstration_description=registration.demonstration_description,
        fee_amount=registration.fee_amount,
        submitted_at=registration.submitted_at,
        stand_status=(
            registration.stand_status
            if registration.stand_status == StandStatus.ASSIGNED
            else StandStatus.UNASSIGNED
        ),
        stand_number=stand_number,
        documents=[PublicDocument.model_validate(document) for document in documents],
        document_types=[PublicDocumentType.model_validate(t) for t in document_types],
    )


@router.get("/registrations/me")
def read_my_registration(token: AccessToken, db: DbSession) -> PublicRegistrationRead:
    return _registration_view(db, _by_token(db, ExhibitorRegistration, token))


@router.patch("/registrations/me")
def update_my_registration(
    body: PublicRegistrationUpdate, token: AccessToken, db: DbSession
) -> PublicRegistrationRead:
    registration = _by_token(db, ExhibitorRegistration, token)
    if registration.status not in _EDITABLE:
        raise conflict("registration_locked")
    exhibitor = db.get_one(Exhibitor, registration.exhibitor_id)
    changes = body.model_dump(exclude_unset=True)
    registration_changes = {
        k: v for k, v in changes.items() if k in PublicRegistrationFields.model_fields
    }
    exhibitor_changes = {k: v for k, v in changes.items() if k not in registration_changes}
    reject_nulls(ExhibitorRegistration, registration_changes)
    reject_nulls(Exhibitor, exhibitor_changes)
    for name, value in registration_changes.items():
        setattr(registration, name, value)
    for name, value in exhibitor_changes.items():
        setattr(exhibitor, name, value)
    apply_legal_id(exhibitor, exhibitor_changes, is_new=False)
    if {"linear_meters", "needs_electricity"} & registration_changes.keys():
        registration.fee_amount = registration_fee(
            db, registration.fair_id, registration.linear_meters, registration.needs_electricity
        )
    db.commit()
    return _registration_view(db, registration)


@router.post("/registrations/me/submit")
def submit_my_registration(token: AccessToken, db: DbSession) -> PublicRegistrationRead:
    registration = _by_token(db, ExhibitorRegistration, token)
    if registration.status not in _EDITABLE:
        raise conflict("registration_locked")
    registration.status = RegistrationStatus.SUBMITTED
    registration.submitted_at = datetime.now(UTC)
    db.commit()
    return _registration_view(db, registration)


@router.post("/registrations/me/documents", status_code=status.HTTP_201_CREATED)
def upload_my_document(
    token: AccessToken,
    document_type_id: Annotated[uuid.UUID, Form()],
    file: UploadFile,
    db: DbSession,
    expires_at: Annotated[AwareDatetime | None, Form()] = None,
) -> PublicRegistrationRead:
    registration = _by_token(db, ExhibitorRegistration, token)
    if registration.status in _CLOSED:
        raise conflict("registration_locked")
    fair = db.get_one(Fair, registration.fair_id)
    check_document_type(db, document_type_id, fair.organization_id, (DocumentScope.EXHIBITOR,))
    db.add(
        RegistrationDocument(
            registration_id=registration.id,
            document_type_id=document_type_id,
            expires_at=expires_at,
            file_path=save_upload(file, Folder.REGISTRATION_DOCUMENTS, DOCUMENTS),
        )
    )
    db.commit()
    return _registration_view(db, registration)


# --- Partnership --------------------------------------------------------------------------


@router.post(
    "/fairs/{slug}/sponsorships",
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[PublicFormGuard],
)
def request_sponsorship(
    slug: str, body: PublicSponsorshipCreate, db: DbSession, background: BackgroundTasks
) -> Accepted:
    if body.fax_number:
        return Accepted()
    fair = _open_fair(db, slug)
    offer_id = None
    if body.offer_code is not None:
        offer_id = db.execute(
            select(PartnershipOffer.id).where(
                PartnershipOffer.fair_id == fair.id, PartnershipOffer.code == body.offer_code
            )
        ).scalar_one_or_none()
        if offer_id is None:
            raise field_error("offer_code", "invalid_reference")

    # Same rule as exhibitors: reuse the record only for the address already on file.
    sponsor = db.scalars(
        select(Sponsor).where(
            Sponsor.organization_id == fair.organization_id,
            Sponsor.email == body.email,
            Sponsor.deleted_at.is_(None),
        )
    ).first()
    if sponsor is None:
        sponsor = Sponsor(
            organization_id=fair.organization_id,
            company_name=body.company_name,
            contact_name=body.contact_name,
            email=body.email,
            phone=body.phone,
            address=body.address,
            is_institution=body.is_institution,
            consent_at=datetime.now(UTC),
        )
        db.add(sponsor)
        db.flush()

    sponsorship = Sponsorship(
        sponsor_id=sponsor.id,
        fair_id=fair.id,
        offer_id=offer_id,
        type=body.type,
        message=body.message,
        status=SponsorshipStatus.REQUESTED,
    )
    token = _issue_link(sponsorship)
    db.add(sponsorship)
    db.commit()
    _send_link(
        background,
        to=body.email,
        kind=LinkKind.SPONSORSHIP,
        locale=body.locale,
        fair=fair,
        token=token,
    )
    return Accepted()


def _sponsorship_view(db: Session, sponsorship: Sponsorship) -> PublicSponsorshipRead:
    fair = db.get_one(Fair, sponsorship.fair_id)
    sponsor = db.get_one(Sponsor, sponsorship.sponsor_id)
    offer = db.get(PartnershipOffer, sponsorship.offer_id) if sponsorship.offer_id else None
    return PublicSponsorshipRead(
        fair=fair_ref(fair),
        company_name=sponsor.company_name,
        contact_name=sponsor.contact_name,
        offer=PublicOffer.model_validate(offer) if offer else None,
        type=sponsorship.type,
        message=sponsorship.message,
        status=sponsorship.status,
        quote_amount=sponsorship.quote_amount,
        amount=sponsorship.amount,
        visual_status=sponsorship.visual_status,
        has_logo=sponsorship.logo_path is not None,
        has_visual=sponsorship.visual_path is not None,
        is_displayed=sponsorship.is_displayed,
    )


@router.get("/sponsorships/me")
def read_my_sponsorship(token: AccessToken, db: DbSession) -> PublicSponsorshipRead:
    return _sponsorship_view(db, _by_token(db, Sponsorship, token))


@router.post("/sponsorships/me/accept")
def accept_my_quote(token: AccessToken, db: DbSession) -> PublicSponsorshipRead:
    sponsorship = _by_token(db, Sponsorship, token)
    if sponsorship.status != SponsorshipStatus.QUOTED:
        raise conflict("no_quote_to_accept")
    sponsorship.status = SponsorshipStatus.ACCEPTED
    db.commit()
    return _sponsorship_view(db, sponsorship)


def _upload_artwork(db: Session, token: str, column: str, upload: UploadFile) -> Sponsorship:
    sponsorship = _by_token(db, Sponsorship, token)
    if sponsorship.status == SponsorshipStatus.DECLINED:
        raise conflict("sponsorship_declined")
    # A new logo or visual must be validated again before it is shown to the public.
    sponsorship.is_displayed = False
    if column == "visual_path":
        sponsorship.visual_status = VisualStatus.NEW_RECEIVED
        swap_file(db, sponsorship, column, upload, Folder.SPONSOR_VISUALS, DOCUMENTS)
    else:
        swap_file(db, sponsorship, column, upload, Folder.SPONSOR_LOGOS, IMAGES)
    return sponsorship


@router.put("/sponsorships/me/logo")
def upload_my_logo(token: AccessToken, file: UploadFile, db: DbSession) -> PublicSponsorshipRead:
    return _sponsorship_view(db, _upload_artwork(db, token, "logo_path", file))


@router.put("/sponsorships/me/visual")
def upload_my_visual(token: AccessToken, file: UploadFile, db: DbSession) -> PublicSponsorshipRead:
    return _sponsorship_view(db, _upload_artwork(db, token, "visual_path", file))


# --- Visitor booking ----------------------------------------------------------------------


@router.post(
    "/fairs/{slug}/bookings",
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[PublicFormGuard],
)
def book_entry(
    slug: str, body: PublicBookingCreate, db: DbSession, background: BackgroundTasks
) -> Accepted:
    """Reserve entries; the booking stays pending until it is paid."""
    if body.fax_number:
        return Accepted()
    fair = _open_fair(db, slug)
    if fair.end_date < datetime.now(UTC).date():
        raise conflict("fair_closed")
    booking = VisitorBooking(
        fair_id=fair.id,
        full_name=body.full_name,
        email=body.email,
        quantity=body.quantity,
        amount=booking_amount(db, fair.id, body.quantity),
        locale=body.locale,
        consent_at=datetime.now(UTC),
        anonymize_after=booking_anonymize_after(db, fair.id),
    )
    token = _issue_link(booking)
    db.add(booking)
    db.commit()
    _send_link(
        background, to=body.email, kind=LinkKind.BOOKING, locale=body.locale, fair=fair, token=token
    )
    return Accepted()


@router.get("/bookings/me")
def read_my_booking(token: AccessToken, db: DbSession) -> PublicBookingRead:
    booking = _by_token(db, VisitorBooking, token)
    return PublicBookingRead(
        fair=fair_ref(db.get_one(Fair, booking.fair_id)),
        full_name=booking.full_name,
        quantity=booking.quantity,
        amount=booking.amount,
        status=booking.status,
        created_at=booking.created_at,
    )


# --- Resend a personal link ---------------------------------------------------------------


@router.post(
    "/access-links/resend",
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[PublicFormGuard],
)
def resend_link(body: AccessLinkResend, db: DbSession, background: BackgroundTasks) -> Accepted:
    """Send a fresh link to the address on file; the answer never says whether one exists."""
    if body.fax_number:
        return Accepted()
    fair = db.scalars(select(Fair).where(Fair.slug == body.fair_slug)).one_or_none()
    if fair is None or fair.status == FairStatus.DRAFT:
        return Accepted()

    rows: list[Any]
    if body.kind == "registration":
        kind = LinkKind.REGISTRATION
        rows = list(
            db.scalars(
                select(ExhibitorRegistration)
                .join(Exhibitor, Exhibitor.id == ExhibitorRegistration.exhibitor_id)
                .where(
                    ExhibitorRegistration.fair_id == fair.id,
                    Exhibitor.email == body.email,
                    Exhibitor.deleted_at.is_(None),
                )
                .limit(_RESEND_LIMIT)
            )
        )
    elif body.kind == "sponsorship":
        kind = LinkKind.SPONSORSHIP
        rows = list(
            db.scalars(
                select(Sponsorship)
                .join(Sponsor, Sponsor.id == Sponsorship.sponsor_id)
                .where(
                    Sponsorship.fair_id == fair.id,
                    Sponsor.email == body.email,
                    Sponsor.deleted_at.is_(None),
                )
                .limit(_RESEND_LIMIT)
            )
        )
    else:
        kind = LinkKind.BOOKING
        rows = list(
            db.scalars(
                select(VisitorBooking)
                .where(VisitorBooking.fair_id == fair.id, VisitorBooking.email == body.email)
                .limit(_RESEND_LIMIT)
            )
        )

    tokens = [_issue_link(row) for row in rows]
    db.commit()
    for token in tokens:
        _send_link(background, to=body.email, kind=kind, locale=body.locale, fair=fair, token=token)
    return Accepted()

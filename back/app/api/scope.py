"""Tenant isolation: every organizer-managed row resolves to the organization that owns it."""

import uuid
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import not_found
from app.db.base import Entity
from app.models import (
    Announcement,
    Availability,
    DocumentType,
    ExhibitorRegistration,
    Fair,
    FairPricing,
    Funder,
    GrantApplication,
    GrantApplicationDocument,
    GrantCall,
    Invitation,
    LocalOffer,
    Membership,
    Order,
    OrderDocument,
    OrderLine,
    Organization,
    OrganizationDocument,
    PartnershipOffer,
    Payment,
    ProgramEvent,
    RegistrationDocument,
    Shift,
    ShiftAssignment,
    Site,
    Skill,
    Sponsor,
    Sponsorship,
    Stand,
    Supplier,
    Survey,
    SurveyQuestion,
    SurveyQuestionOption,
    SurveyTemplate,
    Task,
    User,
    VisitorBooking,
    VolunteerSkill,
    Zone,
)


@dataclass(frozen=True)
class Scope:
    organization_id: uuid.UUID
    # Set when the row belongs to a single fair; references must then stay in that fair.
    fair_id: uuid.UUID | None


# Rows that carry organization_id themselves.
ORGANIZATION_OWNED: tuple[type[Entity], ...] = (
    DocumentType,
    Funder,
    GrantApplication,
    Invitation,
    LocalOffer,
    OrganizationDocument,
    Payment,
    Skill,
    Sponsor,
    Supplier,
    SurveyTemplate,
)

# Rows reached through a parent: model -> (foreign key column name, parent model).
PARENTS: dict[type[Entity], tuple[str, type[Entity]]] = {
    FairPricing: ("fair_id", Fair),
    Site: ("fair_id", Fair),
    Zone: ("site_id", Site),
    Stand: ("zone_id", Zone),
    ProgramEvent: ("fair_id", Fair),
    ExhibitorRegistration: ("fair_id", Fair),
    RegistrationDocument: ("registration_id", ExhibitorRegistration),
    VolunteerSkill: ("skill_id", Skill),
    Availability: ("fair_id", Fair),
    Shift: ("fair_id", Fair),
    ShiftAssignment: ("shift_id", Shift),
    Task: ("fair_id", Fair),
    Announcement: ("fair_id", Fair),
    VisitorBooking: ("fair_id", Fair),
    PartnershipOffer: ("fair_id", Fair),
    Sponsorship: ("fair_id", Fair),
    Order: ("fair_id", Fair),
    OrderLine: ("order_id", Order),
    OrderDocument: ("order_id", Order),
    GrantCall: ("funder_id", Funder),
    GrantApplicationDocument: ("grant_application_id", GrantApplication),
    Survey: ("fair_id", Fair),
    SurveyQuestionOption: ("question_id", SurveyQuestion),
}


def _column_value(db: Session, model: type[Entity], column: str, row_id: uuid.UUID) -> object:
    return db.execute(
        select(model.__table__.c[column]).where(model.__table__.c.id == row_id)
    ).scalar_one_or_none()


def resolve_scope(db: Session, model: type[Entity], row_id: uuid.UUID) -> Scope | None:
    """Scope of an existing row, or None if the row does not exist."""
    if model is Organization:
        exists = _column_value(db, Organization, "id", row_id)
        return Scope(row_id, None) if exists is not None else None
    if model is Fair:
        organization_id = _column_value(db, Fair, "organization_id", row_id)
        return Scope(organization_id, row_id) if isinstance(organization_id, uuid.UUID) else None
    if model in ORGANIZATION_OWNED:
        organization_id = _column_value(db, model, "organization_id", row_id)
        return Scope(organization_id, None) if isinstance(organization_id, uuid.UUID) else None
    if model is SurveyQuestion:
        # A question belongs either to a survey or to a template.
        row = db.execute(
            select(SurveyQuestion.survey_id, SurveyQuestion.template_id).where(
                SurveyQuestion.id == row_id
            )
        ).one_or_none()
        if row is None:
            return None
        if row.survey_id is not None:
            return resolve_scope(db, Survey, row.survey_id)
        return resolve_scope(db, SurveyTemplate, row.template_id)
    column, parent = PARENTS[model]
    parent_id = _column_value(db, model, column, row_id)
    return resolve_scope(db, parent, parent_id) if isinstance(parent_id, uuid.UUID) else None


def is_member(db: Session, user: User, organization_id: uuid.UUID) -> bool:
    if user.is_platform_admin:
        return True
    return (
        db.execute(
            select(Membership.id).where(
                Membership.user_id == user.id, Membership.organization_id == organization_id
            )
        ).first()
        is not None
    )


def authorized_scope(db: Session, user: User, model: type[Entity], row_id: uuid.UUID) -> Scope:
    """Scope of the row if the user may manage it; 404 otherwise, to hide other tenants' data."""
    scope = resolve_scope(db, model, row_id)
    if scope is None or not is_member(db, user, scope.organization_id):
        raise not_found()
    return scope

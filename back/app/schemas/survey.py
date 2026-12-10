import uuid
from datetime import datetime
from typing import Annotated, Self

from pydantic import AwareDatetime, Field, model_validator

from app.models.enums import Locale, QuestionType, StatKey, SurveyStatus
from app.schemas.common import (
    Code,
    EntityRead,
    InputModel,
    LocalizedName,
    LocalizedText,
    LongText,
    Name,
    Slug,
    partial_model,
)

Position = Annotated[int, Field(ge=0, le=1000)]


class SurveyTemplateCreate(InputModel):
    name: Name
    description: LongText | None = None


SurveyTemplateUpdate = partial_model(SurveyTemplateCreate, "SurveyTemplateUpdate")


class SurveyTemplateRead(EntityRead):
    organization_id: uuid.UUID
    name: str
    description: str | None


class SurveyCreate(InputModel):
    # Questions and options of the template are copied into the new survey.
    template_id: uuid.UUID | None = None
    title: LocalizedName
    public_slug: Slug
    status: SurveyStatus = SurveyStatus.DRAFT
    opens_at: AwareDatetime | None = None
    closes_at: AwareDatetime | None = None

    @model_validator(mode="after")
    def _times_ordered(self) -> Self:
        if self.opens_at and self.closes_at and self.closes_at <= self.opens_at:
            msg = "closes_at must be after opens_at"
            raise ValueError(msg)
        return self


class SurveyUpdate(InputModel):
    title: LocalizedName | None = None
    public_slug: Slug | None = None
    status: SurveyStatus | None = None
    opens_at: AwareDatetime | None = None
    closes_at: AwareDatetime | None = None


class SurveyRead(EntityRead):
    fair_id: uuid.UUID
    template_id: uuid.UUID | None
    title: dict[Locale, str]
    public_slug: str
    status: SurveyStatus
    opens_at: datetime | None
    closes_at: datetime | None


class SurveyQuestionCreate(InputModel):
    position: Position
    type: QuestionType
    label: LocalizedName
    help_text: LocalizedText | None = None
    required: bool = False
    stat_key: StatKey | None = None


SurveyQuestionUpdate = partial_model(SurveyQuestionCreate, "SurveyQuestionUpdate")


class SurveyQuestionRead(EntityRead):
    survey_id: uuid.UUID | None
    template_id: uuid.UUID | None
    position: int
    type: QuestionType
    label: dict[Locale, str]
    help_text: dict[Locale, str] | None
    required: bool
    stat_key: StatKey | None


class SurveyQuestionOptionCreate(InputModel):
    position: Position
    code: Code
    label: LocalizedName


SurveyQuestionOptionUpdate = partial_model(SurveyQuestionOptionCreate, "SurveyQuestionOptionUpdate")


class SurveyQuestionOptionRead(EntityRead):
    question_id: uuid.UUID
    position: int
    code: str
    label: dict[Locale, str]

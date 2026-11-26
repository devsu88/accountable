"""Request models, with the spec's validation. Messages are written for the person using the form."""

from datetime import date, datetime, timedelta
from typing import Literal

from email_validator import EmailNotValidError, validate_email
from pydantic import BaseModel, Field, ValidationInfo, field_validator

from . import rules

MAX_VALUE = 1_000_000_000_000  # keeps sums and the database's integers safe

StageKey = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
StatusKey = Literal["lead", "qualified", "customer"]
ActivityType = Literal["note", "call", "email"]


def _required_text(value: str | None, message: str) -> str:
    value = (value or "").strip()
    if not value:
        raise ValueError(message)
    return value


def _optional_text(value: str | None) -> str | None:
    value = (value or "").strip()
    return value or None


def _website(value: str | None) -> str | None:
    value = _optional_text(value)
    if value and "://" not in value:
        value = "https://" + value
    return value


def _email(value: str | None) -> str | None:
    value = _optional_text(value)
    if value is None:
        return None
    try:
        return validate_email(value, check_deliverability=False).normalized
    except EmailNotValidError:
        raise ValueError("Enter a valid email address") from None


def _happened_at(value: datetime) -> datetime:
    if value.tzinfo is not None:
        value = value.astimezone().replace(tzinfo=None)
    if value > rules.now() + timedelta(minutes=1):
        raise ValueError("The date can't be in the future")
    return value


# ---- organizations ----


# Frozen, since a request body is only read; that lets OrganizationIn narrow its fields.
class OrganizationPatch(BaseModel, frozen=True):
    name: str | None = None
    website: str | None = None
    industry: str | None = None
    notes: str | None = None

    _name = field_validator("name")(lambda v: _required_text(v, "Enter a name"))
    _website = field_validator("website")(lambda v: _website(v))
    _text = field_validator("industry", "notes")(lambda v: _optional_text(v))


class OrganizationIn(OrganizationPatch):
    """A new organization: a patch whose name is required."""

    name: str


# ---- contacts ----


# Frozen, since a request body is only read; that lets ContactIn narrow its fields.
class ContactPatch(BaseModel, frozen=True):
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    job_title: str | None = None
    organization_id: int | None = None
    status: StatusKey | None = None

    _name = field_validator("name")(lambda v: _required_text(v, "Enter a name"))
    _email = field_validator("email")(lambda v: _email(v))
    _text = field_validator("phone", "job_title")(lambda v: _optional_text(v))

    @field_validator("status")
    @classmethod
    def _status_not_null(cls, value):
        if value is None:
            raise ValueError("Choose a status")
        return value


class ContactIn(ContactPatch):
    """A new contact: a patch whose name is required and whose status defaults to lead."""

    name: str
    status: StatusKey = "lead"


# ---- deals ----


class DealIn(BaseModel):
    name: str
    organization_id: int
    contact_id: int | None = None
    stage: StageKey = "new"
    value: int = Field(0, ge=0, le=MAX_VALUE)
    probability: int | None = Field(None, ge=0, le=100)
    close_date: date | None = None

    _name = field_validator("name")(lambda v: _required_text(v, "Enter a name"))


class DealPatch(BaseModel):
    name: str | None = None
    organization_id: int | None = None
    contact_id: int | None = None
    stage: StageKey | None = None
    value: int | None = Field(None, ge=0, le=MAX_VALUE)
    probability: int | None = Field(None, ge=0, le=100)
    close_date: date | None = None

    _name = field_validator("name")(lambda v: _required_text(v, "Enter a name"))

    @field_validator("organization_id", "stage", "value", "probability")
    @classmethod
    def _not_null(cls, value, info: ValidationInfo):
        if value is None:
            raise ValueError("This field can't be empty")
        return value


class DealMove(BaseModel):
    stage: StageKey
    index: int = Field(ge=0)


# ---- activities ----


class ActivityIn(BaseModel):
    type: ActivityType
    contact_id: int | None = None
    deal_id: int | None = Field(None, validate_default=True)
    description: str
    happened_at: datetime
    follow_up_date: date | None = None
    done: bool = False

    _description = field_validator("description")(lambda v: _required_text(v, "Enter a description"))
    _happened_at = field_validator("happened_at")(lambda v: _happened_at(v))

    @field_validator("deal_id")
    @classmethod
    def _exactly_one_parent(cls, value, info: ValidationInfo):
        if "contact_id" in info.data and (value is None) == (info.data["contact_id"] is None):
            raise ValueError("Choose a contact or a deal, not both and not neither")
        return value


class ActivityPatch(BaseModel):
    type: ActivityType | None = None
    description: str | None = None
    happened_at: datetime | None = None
    follow_up_date: date | None = None
    done: bool | None = None

    _description = field_validator("description")(lambda v: _required_text(v, "Enter a description"))

    @field_validator("happened_at")
    @classmethod
    def _past(cls, value):
        if value is None:
            raise ValueError("Enter when it happened")
        return _happened_at(value)

    @field_validator("type", "done")
    @classmethod
    def _not_null(cls, value):
        if value is None:
            raise ValueError("This field can't be empty")
        return value

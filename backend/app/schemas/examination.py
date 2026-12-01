from datetime import datetime, timezone
from typing import Annotated

from pydantic import AwareDatetime, BaseModel, Field, StringConstraints, model_validator

Code = Annotated[str, StringConstraints(strip_whitespace=True, to_upper=True, min_length=1, max_length=30)]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150)]
ID = Annotated[int, Field(gt=0)]
UID = Annotated[str, StringConstraints(strip_whitespace=True, to_upper=True, pattern=r"^(?:[0-9A-F]{8}|[0-9A-F]{14}|[0-9A-F]{20})$")]


class SessionInput(BaseModel):
    starts_at: AwareDatetime
    ends_at: AwareDatetime

    @model_validator(mode="after")
    def validate_window(self):
        if self.ends_at <= self.starts_at:
            raise ValueError("Session end must follow the start")
        return self

    def database_values(self) -> dict[str, datetime]:
        return {
            key: value.astimezone(timezone.utc).replace(tzinfo=None)
            for key, value in self.model_dump().items()
        }


class SubjectInput(BaseModel):
    code: Code
    name: Name


class ExamInput(BaseModel):
    session_id: ID
    subject_id: ID


class RoomInput(SubjectInput):
    capacity: int = Field(gt=0)


class SeatInput(BaseModel):
    label: Code


class RegistrationInput(BaseModel):
    student_id: ID


class Assignment(BaseModel):
    registration_id: ID
    seat_id: ID


class AllocationInput(BaseModel):
    assignments: list[Assignment] = Field(min_length=1, max_length=10000)


class CardInput(BaseModel):
    uid: UID
    student_id: ID


class ScanInput(BaseModel):
    uid: UID
    session_id: ID
    room_id: ID

from datetime import date
from typing import Optional

from pydantic import BaseModel, Field, field_validator


class TimeEntryBase(BaseModel):
    date: date = Field(..., description="Entry date (ISO date string)")
    person: str = Field(..., min_length=1, description="Person's name")
    team: str = Field(..., min_length=1, description="Team name")
    description: str = Field(..., min_length=1, description="Work description")
    duration_hours: float = Field(..., gt=0, description="Duration in decimal hours, must be > 0")

    @field_validator("person", "team", "description")
    @classmethod
    def non_blank(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("must not be blank")
        return v.strip()


class TimeEntryCreate(TimeEntryBase):
    pass


class TimeEntry(TimeEntryBase):
    id: str
    created_at: str

    class Config:
        from_attributes = True

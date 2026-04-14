from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from datetime import date
from typing import List, Optional

from app.models import TimeEntryCreate, TimeEntry
from app import store


app = FastAPI(title="HTML Time Tracker API", version="0.1.0")

# CORS - permissive for demo; DevOps can tighten origins later
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/api/v1/entries", response_model=TimeEntry, status_code=201)
async def create_time_entry(payload: TimeEntryCreate) -> TimeEntry:
    # Pydantic has already validated the payload; just pass through to store
    entry_dict = store.create_entry(payload.model_dump())
    return TimeEntry(**entry_dict)


@app.get("/api/v1/entries", response_model=List[TimeEntry])
async def list_time_entries(
    date: Optional[date] = Query(default=None, description="Filter by exact date (YYYY-MM-DD)"),
    person: Optional[str] = Query(default=None, description="Filter by exact person name (case-insensitive)"),
) -> List[TimeEntry]:
    entries = store.list_entries(date_filter=date, person_filter=person)
    return [TimeEntry(**e) for e in entries]

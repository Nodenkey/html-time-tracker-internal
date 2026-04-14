from __future__ import annotations

from datetime import datetime, date
import uuid
from typing import List, Optional, Dict, Any


# In-memory store organised by resource type
store: Dict[str, Dict[str, Dict[str, Any]]] = {
    "entries": {}
}


# Seed with a few realistic example entries
_seed_entries = [
    {
        "date": date(2026, 4, 13),
        "person": "Alice Johnson",
        "team": "Data Engineering",
        "description": "Built initial time tracking data model",
        "duration_hours": 2.5,
    },
    {
        "date": date(2026, 4, 13),
        "person": "Bob Mensah",
        "team": "Platform",
        "description": "Investigated Railway deployment options",
        "duration_hours": 1.75,
    },
    {
        "date": date(2026, 4, 14),
        "person": "Alice Johnson",
        "team": "Data Engineering",
        "description": "Paired with frontend on HTML form wiring",
        "duration_hours": 3.0,
    },
]


def _init_seed_data() -> None:
    for entry in _seed_entries:
        create_entry(entry)


def list_entries(*, date_filter: Optional[date] = None, person_filter: Optional[str] = None) -> List[Dict[str, Any]]:
    """Return all entries, optionally filtered by exact date and/or person.

    Filters are applied with AND semantics when both are provided.
    Person filter is case-insensitive exact match.
    """

    entries = list(store["entries"].values())

    if date_filter is not None:
        entries = [e for e in entries if e["date"] == date_filter]

    if person_filter is not None:
        person_norm = person_filter.strip().lower()
        entries = [e for e in entries if e["person"].lower() == person_norm]

    # Sort by date then created_at for a stable order (newest last)
    entries.sort(key=lambda e: (e["date"], e["created_at"]))
    return entries


def create_entry(data: Dict[str, Any]) -> Dict[str, Any]:
    """Create a new time entry and store it.

    Expects keys: date (date), person, team, description, duration_hours.
    """

    entry_id = str(uuid.uuid4())
    now_iso = datetime.utcnow().isoformat()

    entry = {
        "id": entry_id,
        "created_at": now_iso,
        **data,
    }

    store["entries"][entry_id] = entry
    return entry


# Initialise seed data at import time
_init_seed_data()

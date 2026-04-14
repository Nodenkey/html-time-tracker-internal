from datetime import date

from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_get_entries_returns_seed_data():
    response = client.get("/api/v1/entries")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 3


def test_post_entry_creates_new_entry():
    payload = {
        "date": date(2026, 4, 15).isoformat(),
        "person": "Test User",
        "team": "QA",
        "description": "Manual verification of time tracker",
        "duration_hours": 1.5,
    }
    response = client.post("/api/v1/entries", json=payload)
    assert response.status_code == 201
    body = response.json()
    assert body["id"]
    assert body["person"] == payload["person"]
    assert body["duration_hours"] == payload["duration_hours"]


def test_get_entries_filter_by_date_and_person():
    # Use a known seed entry (Alice Johnson on 2026-04-13)
    response = client.get("/api/v1/entries", params={"date": "2026-04-13", "person": "Alice Johnson"})
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 1
    for entry in data:
        assert entry["date"] == "2026-04-13"
        assert entry["person"].lower() == "alice johnson"


def test_post_entry_validation_error_for_non_positive_duration():
    payload = {
        "date": date(2026, 4, 15).isoformat(),
        "person": "Test User",
        "team": "QA",
        "description": "Invalid duration test",
        "duration_hours": 0,
    }
    response = client.post("/api/v1/entries", json=payload)
    assert response.status_code == 422

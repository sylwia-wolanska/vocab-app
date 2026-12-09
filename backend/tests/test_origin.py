import pytest
from fastapi.testclient import TestClient

from app.core.config import settings

SECRET = "test-origin-secret"


@pytest.fixture
def secret_on(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "origin_secret", SECRET)


def test_check_is_off_without_a_secret(client: TestClient) -> None:
    response = client.get("/openapi.json")

    assert response.status_code == 200


@pytest.mark.usefixtures("secret_on")
def test_request_without_header_is_refused(client: TestClient) -> None:
    response = client.get("/openapi.json")

    assert response.status_code == 403


@pytest.mark.usefixtures("secret_on")
def test_request_with_wrong_header_is_refused(client: TestClient) -> None:
    response = client.get("/openapi.json", headers={"X-Origin-Verify": "wrong"})

    assert response.status_code == 403


@pytest.mark.usefixtures("secret_on")
def test_request_with_right_header_is_allowed(client: TestClient) -> None:
    response = client.get("/openapi.json", headers={"X-Origin-Verify": SECRET})

    assert response.status_code == 200


@pytest.mark.usefixtures("secret_on")
def test_health_stays_open_without_header(client: TestClient) -> None:
    response = client.get("/api/v1/health")

    assert response.status_code == 200

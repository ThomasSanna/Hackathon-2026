import os
from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

# Must run before any app module reads the settings. Database settings come from the
# root .env locally and from the job environment in CI.
os.environ.setdefault("ENVIRONMENT", "test")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-that-is-long-enough-for-hs256")

from app.main import create_app


@pytest.fixture
def client() -> Iterator[TestClient]:
    with TestClient(create_app()) as test_client:
        yield test_client

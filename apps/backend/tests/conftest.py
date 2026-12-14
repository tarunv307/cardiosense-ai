import os
import sys
from pathlib import Path
import pytest
from fastapi.testclient import TestClient

# Ensure backend app is importable
BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

os.environ["APP_ENV"] = "development"
os.environ["ALLOW_DEV_AUTH_BYPASS"] = "true"
os.environ["DEMO_MODE"] = "false"

from app.config import get_settings  # noqa: E402
from app.firebase.client import firebase_bridge  # noqa: E402
from app.main import create_app  # noqa: E402
from app.services.rate_limiter import rate_limiter  # noqa: E402


@pytest.fixture(autouse=True)
def reset_state():
    get_settings.cache_clear()
    firebase_bridge.memory.reset()
    rate_limiter._hits.clear()
    yield
    firebase_bridge.memory.reset()


@pytest.fixture()
def client():
    app = create_app()
    return TestClient(app)


def auth_headers(uid: str = "user_alice"):
    return {"Authorization": f"Bearer dev:{uid}"}

from conftest import auth_headers


def test_health_endpoint(client):
    resp = client.get("/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["demo_mode"] is False


def test_unauthenticated_access_rejected(client):
    assert client.get("/devices").status_code == 401
    assert client.get("/recordings").status_code == 401
    assert client.get("/caretakers").status_code == 401
    assert client.get("/sos/history").status_code == 401


def test_per_user_data_isolation(client):
    reg = client.post(
        "/devices/register",
        json={"device_id": "cs-c3-001", "name": "Alice Chest Module"},
        headers=auth_headers("alice"),
    )
    assert reg.status_code == 200
    device_key = reg.json()["device_key"]
    assert device_key.startswith("alice:")

    rec = client.post(
        "/recordings",
        json={"device_id": "cs-c3-001", "label": "Morning Strip"},
        headers=auth_headers("alice"),
    )
    assert rec.status_code == 200
    rec_id = rec.json()["id"]

    # Bob cannot see Alice's device or recording
    assert client.get("/devices", headers=auth_headers("bob")).json()["devices"] == []
    assert client.get(f"/recordings/{rec_id}", headers=auth_headers("bob")).status_code == 404


def test_dev_bypass_disabled_in_production(client, monkeypatch):
    from app.config import get_settings

    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("ALLOW_DEV_AUTH_BYPASS", "true")
    get_settings.cache_clear()

    resp = client.get("/devices", headers=auth_headers("alice"))
    assert resp.status_code == 401
    get_settings.cache_clear()


def test_device_hmac_heartbeat(client):
    reg = client.post(
        "/devices/register",
        json={"device_id": "cs-c3-hmac"},
        headers=auth_headers("alice"),
    )
    device_key = reg.json()["device_key"]

    hb = client.post(
        "/devices/cs-c3-hmac/heartbeat",
        json={"lead_off_active": False, "motion_state": "RESTING", "source": "WIFI_FALLBACK"},
        headers={"X-Device-Key": device_key},
    )
    assert hb.status_code == 200
    assert hb.json()["device"]["last_auth_mode"] == "device_hmac"
    assert hb.json()["device"]["battery_pct"] is None

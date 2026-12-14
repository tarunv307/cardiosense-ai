import asyncio
import pytest
from conftest import auth_headers


def test_caretaker_verify_revoke_and_sos_escalation(client):
    # Invite two caretakers: verify one, revoke the second
    c1 = client.post(
        "/caretakers",
        json={"name": "Priya", "phone": "+919876543210", "email": "priya@example.com", "relationship": "Spouse"},
        headers=auth_headers("alice"),
    ).json()
    c1_id = c1["caretaker"]["id"]
    c1_code = c1["verification_code_preview"]

    ver = client.post(
        "/caretakers/verify",
        json={"caretaker_id": c1_id, "verification_code": c1_code},
        headers=auth_headers("alice"),
    )
    assert ver.status_code == 200
    assert ver.json()["caretaker"]["verified"] is True

    c2 = client.post(
        "/caretakers",
        json={"name": "Old Contact", "phone": "+919000000000", "email": "old@example.com"},
        headers=auth_headers("alice"),
    ).json()
    c2_id = c2["caretaker"]["id"]
    client.post(
        "/caretakers/verify",
        json={"caretaker_id": c2_id, "verification_code": c2["verification_code_preview"]},
        headers=auth_headers("alice"),
    )
    rev = client.delete(f"/caretakers/{c2_id}", headers=auth_headers("alice"))
    assert rev.status_code == 200

    # Trigger fall SOS with immediate 0s escalation
    sos = client.post(
        "/sos/trigger",
        json={
            "trigger_type": "FALL_DETECTED",
            "reason": "MPU6050 impact + immobility",
            "location_shared": True,
            "latitude": 13.0827,
            "longitude": 80.2707,
            "countdown_seconds": 0,
        },
        headers=auth_headers("alice"),
    )
    assert sos.status_code == 200
    body = sos.json()
    assert body["india_emergency_number"] == "112"
    # Revoked caretaker must NOT appear in delivery_log
    notified_ids = {entry["caretaker_id"] for entry in body["delivery_log"]}
    assert c1_id in notified_ids
    assert c2_id not in notified_ids


def test_sos_cancel_within_countdown(client):
    trig = client.post(
        "/sos/trigger",
        json={"trigger_type": "FALL_DETECTED", "reason": "Test fall", "countdown_seconds": 15},
        headers=auth_headers("alice"),
    )
    assert trig.status_code == 200
    event_id = trig.json()["id"]
    assert trig.json()["status"] == "COUNTDOWN"

    cancel = client.post(
        "/sos/cancel",
        json={"event_id": event_id},
        headers=auth_headers("alice"),
    )
    assert cancel.status_code == 200
    assert cancel.json()["status"] == "CANCELLED"


@pytest.mark.asyncio
async def test_server_side_countdown_auto_escalates_even_if_phone_disconnects():
    from app.notifications.sos_service import sos_service

    event = await sos_service.trigger_sos(
        uid="alice_offline",
        trigger_type="FALL_DETECTED",
        reason="Phone lost BLE/network",
        countdown_seconds=1,
    )
    assert event["status"] == "COUNTDOWN"
    await asyncio.sleep(1.3)
    history = sos_service
    from app.firebase.client import firebase_bridge

    stored = firebase_bridge.memory.get_doc("alice_offline", "sos_events", event["id"])
    assert stored is not None
    assert stored["status"] in ("DELIVERED", "DELIVERY_FAILED")

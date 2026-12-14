"""Server-side Fall Detection Countdown & SOS Escalation Service.

Countdown is enforced server-side so that if the user's phone disconnects during
the 15-second "Are you okay?" window, the backend still escalates SOS automatically.
"""
from __future__ import annotations

import asyncio
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional
import uuid

import httpx

from app.config import get_settings
from app.firebase.client import firebase_bridge
from app.models.schemas import utc_now_iso

INDIA_EMERGENCY_NUMBER = "112"


class SosService:
    def __init__(self) -> None:
        self._timers: Dict[str, asyncio.Task[None]] = {}

    async def trigger_sos(
        self,
        uid: str,
        trigger_type: str,
        reason: str,
        device_id: Optional[str] = None,
        location_shared: bool = False,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
        countdown_seconds: Optional[int] = None,
    ) -> Dict[str, Any]:
        settings = get_settings()
        delay = settings.sos_countdown_seconds if countdown_seconds is None else countdown_seconds
        now = datetime.now(timezone.utc)
        deadline = now + timedelta(seconds=delay)
        event_id = f"sos_{uuid.uuid4().hex[:12]}"

        event = {
            "id": event_id,
            "user_id": uid,
            "device_id": device_id,
            "trigger_type": trigger_type,
            "reason": reason,
            "status": "COUNTDOWN" if delay > 0 else "ESCALATED",
            "triggered_at_utc": now.isoformat(),
            "countdown_ends_at_utc": deadline.isoformat(),
            "resolved_at_utc": None,
            "location_shared": bool(location_shared and latitude is not None and longitude is not None),
            "latitude": latitude if location_shared else None,
            "longitude": longitude if location_shared else None,
            "india_emergency_number": INDIA_EMERGENCY_NUMBER,
            "delivery_log": [],
        }

        firebase_bridge.memory.set_doc(uid, "sos_events", event_id, event)
        firebase_bridge.sync_doc_best_effort(uid, "sosEvents", event_id, event)
        firebase_bridge.memory.append_audit(
            uid,
            {"action": "SOS_TRIGGERED", "event_id": event_id, "trigger_type": trigger_type, "at_utc": now.isoformat()},
        )

        if delay == 0:
            return await self.escalate_sos(uid, event_id)

        task = asyncio.create_task(self._countdown_then_escalate(uid, event_id, delay))
        self._timers[event_id] = task
        return event

    async def _countdown_then_escalate(self, uid: str, event_id: str, delay: int) -> None:
        try:
            await asyncio.sleep(delay)
            event = firebase_bridge.memory.get_doc(uid, "sos_events", event_id)
            if event and event["status"] == "COUNTDOWN":
                await self.escalate_sos(uid, event_id)
        except asyncio.CancelledError:
            return

    def cancel_sos(self, uid: str, event_id: str) -> Optional[Dict[str, Any]]:
        event = firebase_bridge.memory.get_doc(uid, "sos_events", event_id)
        if not event:
            return None
        if event["status"] in ("DELIVERED", "ESCALATED"):
            return event

        timer = self._timers.pop(event_id, None)
        if timer and not timer.done():
            timer.cancel()

        event["status"] = "CANCELLED"
        event["resolved_at_utc"] = utc_now_iso()
        firebase_bridge.memory.set_doc(uid, "sos_events", event_id, event)
        firebase_bridge.sync_doc_best_effort(uid, "sosEvents", event_id, event)
        firebase_bridge.memory.append_audit(
            uid, {"action": "SOS_CANCELLED", "event_id": event_id, "at_utc": utc_now_iso()}
        )
        return event

    async def escalate_sos(self, uid: str, event_id: str) -> Optional[Dict[str, Any]]:
        event = firebase_bridge.memory.get_doc(uid, "sos_events", event_id)
        if not event:
            return None

        timer = self._timers.pop(event_id, None)
        if timer and not timer.done():
            timer.cancel()

        caretakers = firebase_bridge.memory.get_collection(uid, "caretakers")
        authorized = [c for c in caretakers.values() if c.get("verified") and not c.get("revoked")]

        delivery_log: List[Dict[str, str]] = []
        any_success = False

        loc_text = ""
        if event.get("location_shared") and event.get("latitude") is not None:
            loc_text = f" Location: https://maps.google.com/?q={event['latitude']},{event['longitude']}"

        message_body = (
            f"CardioSense AI SOS ({event['trigger_type']}): {event['reason']}."
            f"{loc_text} Please check on the user or call {INDIA_EMERGENCY_NUMBER}."
        )

        for ct in authorized:
            # 1. FCM notification if token present
            fcm_ok = False
            if ct.get("fcm_token"):
                fcm_ok = firebase_bridge.send_fcm_notification(
                    ct["fcm_token"],
                    "CardioSense AI Emergency Alert",
                    message_body,
                    {"event_id": event_id, "trigger_type": event["trigger_type"]},
                )
            delivery_log.append(
                {
                    "caretaker_id": ct["id"],
                    "caretaker_name": ct["name"],
                    "channel": "FCM",
                    "status": "SENT" if fcm_ok else "FAILED",
                    "detail": "Delivered via FCM" if fcm_ok else "FCM token unavailable or Firebase Admin inactive",
                }
            )
            if fcm_ok:
                any_success = True

            # 2. SMS delivery via configured provider
            sms_ok, sms_detail = await self._send_sms(ct.get("phone", ""), message_body)
            delivery_log.append(
                {
                    "caretaker_id": ct["id"],
                    "caretaker_name": ct["name"],
                    "channel": "SMS",
                    "status": "SENT" if sms_ok else "FAILED",
                    "detail": sms_detail,
                }
            )
            if sms_ok:
                any_success = True

        if not authorized:
            delivery_log.append(
                {
                    "caretaker_id": "none",
                    "caretaker_name": "No verified caretaker",
                    "channel": "SMS",
                    "status": "FAILED",
                    "detail": f"No verified active caretaker found. Advise calling {INDIA_EMERGENCY_NUMBER}.",
                }
            )

        event["delivery_log"] = delivery_log
        event["status"] = "DELIVERED" if any_success else "DELIVERY_FAILED"
        event["resolved_at_utc"] = utc_now_iso()
        firebase_bridge.memory.set_doc(uid, "sos_events", event_id, event)
        firebase_bridge.sync_doc_best_effort(uid, "sosEvents", event_id, event)
        firebase_bridge.memory.append_audit(
            uid,
            {
                "action": "SOS_ESCALATED",
                "event_id": event_id,
                "status": event["status"],
                "at_utc": utc_now_iso(),
            },
        )
        return event

    async def _send_sms(self, to_phone: str, body: str) -> tuple[bool, str]:
        settings = get_settings()
        provider = settings.sms_provider.lower().strip()
        if not to_phone:
            return False, "Missing phone number"

        if provider == "twilio" and settings.twilio_account_sid and settings.twilio_auth_token and settings.twilio_from_number:
            url = f"https://api.twilio.com/2010-04-01/Accounts/{settings.twilio_account_sid}/Messages.json"
            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    resp = await client.post(
                        url,
                        auth=(settings.twilio_account_sid, settings.twilio_auth_token),
                        data={"From": settings.twilio_from_number, "To": to_phone, "Body": body},
                    )
                if resp.status_code in (200, 201):
                    return True, "Delivered via Twilio SMS"
                return False, f"Twilio HTTP {resp.status_code}"
            except Exception as exc:
                return False, f"Twilio error: {exc}"

        if provider == "msg91" and settings.msg91_auth_key:
            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    resp = await client.post(
                        "https://control.msg91.com/api/v5/flow/",
                        headers={"authkey": settings.msg91_auth_key, "content-type": "application/json"},
                        json={
                            "template_id": settings.msg91_template_id,
                            "short_url": "0",
                            "recipients": [{"mobiles": to_phone.lstrip("+"), "message": body}],
                        },
                    )
                if resp.status_code in (200, 201, 202):
                    return True, "Delivered via MSG91 SMS"
                return False, f"MSG91 HTTP {resp.status_code}"
            except Exception as exc:
                return False, f"MSG91 error: {exc}"

        return False, f"SMS provider not configured (SMS_PROVIDER={settings.sms_provider}). Call {INDIA_EMERGENCY_NUMBER} if emergency."


sos_service = SosService()

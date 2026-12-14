"""Storage abstraction supporting Cloud Firestore (via Firebase Admin SDK)
with an isolated in-memory backend for unit/integration testing and local offline dev.
"""
from __future__ import annotations

import base64
import json
import threading
from copy import deepcopy
from typing import Any, Dict, List, Optional

from app.config import get_settings

try:
    import firebase_admin
    from firebase_admin import auth as fb_auth
    from firebase_admin import credentials as fb_credentials
    from firebase_admin import firestore as fb_firestore
    from firebase_admin import messaging as fb_messaging
except ImportError:  # pragma: no cover - optional when running lightweight local tests
    firebase_admin = None
    fb_auth = None
    fb_credentials = None
    fb_firestore = None
    fb_messaging = None


class InMemoryStore:
    """Thread-safe structured document store mirroring Firestore user subcollections."""

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self.users: Dict[str, Dict[str, Any]] = {}

    def _ensure_user(self, uid: str) -> Dict[str, Any]:
        if uid not in self.users:
            self.users[uid] = {
                "profile": {},
                "devices": {},
                "recordings": {},
                "chunks": {},  # recording_id -> {seq: chunk_dict}
                "analyses": {},
                "alerts": {},
                "thresholds": {
                    "high_resting_bpm": 110,
                    "low_resting_bpm": 45,
                    "min_signal_quality_score": 50,
                    "fall_detection_enabled": True,
                },
                "caretakers": {},
                "sos_events": {},
                "audit_logs": [],
            }
        return self.users[uid]

    def reset(self) -> None:
        with self._lock:
            self.users.clear()

    def get_collection(self, uid: str, name: str) -> Dict[str, Any]:
        with self._lock:
            return deepcopy(self._ensure_user(uid)[name])

    def set_doc(self, uid: str, collection: str, doc_id: str, data: Dict[str, Any]) -> None:
        with self._lock:
            user = self._ensure_user(uid)
            user[collection][doc_id] = deepcopy(data)

    def get_doc(self, uid: str, collection: str, doc_id: str) -> Optional[Dict[str, Any]]:
        with self._lock:
            user = self._ensure_user(uid)
            item = user[collection].get(doc_id)
            return deepcopy(item) if item is not None else None

    def delete_doc(self, uid: str, collection: str, doc_id: str) -> bool:
        with self._lock:
            user = self._ensure_user(uid)
            return user[collection].pop(doc_id, None) is not None

    def get_thresholds(self, uid: str) -> Dict[str, Any]:
        with self._lock:
            return deepcopy(self._ensure_user(uid)["thresholds"])

    def set_thresholds(self, uid: str, data: Dict[str, Any]) -> None:
        with self._lock:
            self._ensure_user(uid)["thresholds"] = deepcopy(data)

    def append_chunk_idempotent(
        self, uid: str, recording_id: str, sequence_number: int, chunk: Dict[str, Any]
    ) -> bool:
        """Returns True if inserted, False if duplicate sequence number."""
        with self._lock:
            user = self._ensure_user(uid)
            rec_chunks = user["chunks"].setdefault(recording_id, {})
            if sequence_number in rec_chunks:
                return False
            rec_chunks[sequence_number] = deepcopy(chunk)
            return True

    def get_chunks(self, uid: str, recording_id: str) -> List[Dict[str, Any]]:
        with self._lock:
            user = self._ensure_user(uid)
            rec_chunks = user["chunks"].get(recording_id, {})
            return [deepcopy(rec_chunks[seq]) for seq in sorted(rec_chunks.keys())]

    def append_audit(self, uid: str, entry: Dict[str, Any]) -> None:
        with self._lock:
            self._ensure_user(uid)["audit_logs"].append(deepcopy(entry))

    def export_user_data(self, uid: str) -> Dict[str, Any]:
        with self._lock:
            return deepcopy(self._ensure_user(uid))

    def delete_user_data(self, uid: str) -> None:
        with self._lock:
            self.users.pop(uid, None)


class FirebaseBridge:
    """Manages optional Firebase Admin initialization and dual-writes to Firestore when configured."""

    def __init__(self) -> None:
        self.app = None
        self.db = None
        self.memory = InMemoryStore()
        self._initialized = False

    def init_if_configured(self) -> bool:
        if self._initialized:
            return self.app is not None
        self._initialized = True

        settings = get_settings()
        if firebase_admin is None:
            return False

        try:
            if firebase_admin._apps:
                self.app = firebase_admin.get_app()
                self.db = fb_firestore.client(app=self.app)
                return True

            cred = None
            if settings.firebase_service_account_json:
                raw = settings.firebase_service_account_json.strip()
                if not raw.startswith("{"):
                    raw = base64.b64decode(raw).decode("utf-8")
                cred = fb_credentials.Certificate(json.loads(raw))
            elif settings.google_application_credentials:
                cred = fb_credentials.Certificate(settings.google_application_credentials)

            if cred is not None:
                options = {"projectId": settings.firebase_project_id} if settings.firebase_project_id else None
                self.app = firebase_admin.initialize_app(cred, options=options)
                self.db = fb_firestore.client(app=self.app)
                return True
        except Exception:
            self.app = None
            self.db = None
        return False

    @property
    def firestore_ready(self) -> bool:
        self.init_if_configured()
        return self.db is not None

    def sync_doc_best_effort(self, uid: str, collection: str, doc_id: str, data: Dict[str, Any]) -> None:
        if not self.firestore_ready:
            return
        self.db.collection("users").document(uid).collection(collection).document(doc_id).set(data, merge=True)

    def sync_chunk_best_effort(
        self, uid: str, recording_id: str, sequence_number: int, chunk: Dict[str, Any]
    ) -> None:
        if not self.firestore_ready:
            return
        (
            self.db.collection("users")
            .document(uid)
            .collection("recordings")
            .document(recording_id)
            .collection("chunks")
            .document(f"seq_{sequence_number:08d}")
            .set(chunk)
        )

    def send_fcm_notification(self, token: str, title: str, body: str, data: Dict[str, str]) -> bool:
        if not self.firestore_ready or fb_messaging is None or not token:
            return False
        try:
            msg = fb_messaging.Message(
                notification=fb_messaging.Notification(title=title, body=body),
                data=data,
                token=token,
            )
            fb_messaging.send(msg)
            return True
        except Exception:
            return False


firebase_bridge = FirebaseBridge()

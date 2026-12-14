#!/usr/bin/env python3
"""Cross-layer contract verifier for CardioSense AI.

Ensures firmware, web, mobile, and shared BLE protocol JSON remain strictly synchronized.
"""
import json
import re
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    proto = json.loads((ROOT / "shared/protocols/ble-gatt.json").read_text())
    service_uuid = proto["serviceUuid"]
    ecg_uuid = proto["characteristics"]["ecgBatch"]["uuid"]
    motion_uuid = proto["characteristics"]["motionTelemetry"]["uuid"]
    ctrl_uuid = proto["characteristics"]["control"]["uuid"]
    status_uuid = proto["characteristics"]["deviceStatus"]["uuid"]

    targets = [
        ROOT / "firmware/CardioSense/config.h",
        ROOT / "apps/web/src/lib/ble.ts",
        ROOT / "apps/mobile/src/ble/protocol.ts",
    ]
    for path in targets:
        text = path.read_text()
        for uuid_val in (service_uuid, ecg_uuid, motion_uuid, ctrl_uuid, status_uuid):
            assert uuid_val in text, f"Missing UUID {uuid_val} in {path}"

    # Verify EcgBlePacket binary struct size matches 68 bytes
    samples = [2048 + (i * 10) for i in range(25)]
    packed = struct.pack(
        "<BBHIQBB25h",
        1,       # version
        0,       # flags
        250,     # sampleRateHz
        42,      # sequenceNumber
        1765700000000,  # timestampMs
        25,      # sampleCount
        255,     # batteryPct (UNAVAILABLE)
        *samples,
    )
    assert len(packed) == proto["characteristics"]["ecgBatch"]["packetBytes"] == 68

    # Verify MotionBlePacket binary struct size matches 28 bytes
    motion_packed = struct.pack(
        "<BBHQhhhhhhHBB",
        1, 0, 7, 1765700000000, 12, -18, 995, 5, -3, 2, 995, 0, 0
    )
    assert len(motion_packed) == proto["characteristics"]["motionTelemetry"]["packetBytes"] == 28

    # Ensure no smartwatch or SpO2/temp sensor hallucinations exist in UI/firmware
    forbidden_terms = [r"\bspo2\b", r"\bsmartwatch\b"]
    for folder in ("apps/web/src", "apps/mobile/src", "firmware/CardioSense"):
        for f in (ROOT / folder).rglob("*"):
            if f.is_file() and f.suffix in (".ts", ".tsx", ".cpp", ".h", ".ino"):
                content = f.read_text().lower()
                for pat in forbidden_terms:
                    assert not re.search(pat, content), f"Forbidden term {pat} found in {f}"

    print("OK: BLE GATT UUIDs, 68B/28B packet schemas, and sensor integrity checks passed.")


if __name__ == "__main__":
    main()

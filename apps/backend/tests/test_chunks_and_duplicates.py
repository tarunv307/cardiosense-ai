from conftest import auth_headers
from test_ecg_dsp import make_synthetic_ecg_adc


def test_chunk_duplicate_out_of_order_and_missing_tracking(client):
    client.post(
        "/devices/register",
        json={"device_id": "cs-c3-002"},
        headers=auth_headers("alice"),
    )
    rec = client.post(
        "/recordings",
        json={"device_id": "cs-c3-002", "label": "5s Chunk Test"},
        headers=auth_headers("alice"),
    ).json()
    rec_id = rec["id"]

    samples = make_synthetic_ecg_adc(bpm=70.0, duration_s=5.0, fs=250)  # 1250 samples

    # Upload seq 0
    r0 = client.post(
        f"/recordings/{rec_id}/chunks",
        json={
            "device_id": "cs-c3-002",
            "sequence_number": 0,
            "start_timestamp_utc": "2026-12-14T10:00:00Z",
            "sample_rate_hz": 250,
            "samples_raw_adc": samples,
        },
        headers=auth_headers("alice"),
    )
    assert r0.status_code == 200
    assert r0.json()["duplicate"] is False

    # Duplicate seq 0 must be ignored idempotently
    r0_dup = client.post(
        f"/recordings/{rec_id}/chunks",
        json={
            "device_id": "cs-c3-002",
            "sequence_number": 0,
            "start_timestamp_utc": "2026-12-14T10:00:00Z",
            "sample_rate_hz": 250,
            "samples_raw_adc": samples,
        },
        headers=auth_headers("alice"),
    )
    assert r0_dup.status_code == 200
    assert r0_dup.json()["duplicate"] is True

    # Out-of-order seq 2 (seq 1 missing)
    r2 = client.post(
        f"/recordings/{rec_id}/chunks",
        json={
            "device_id": "cs-c3-002",
            "sequence_number": 2,
            "start_timestamp_utc": "2026-12-14T10:00:10Z",
            "sample_rate_hz": 250,
            "samples_raw_adc": samples,
        },
        headers=auth_headers("alice"),
    )
    assert r2.status_code == 200
    assert r2.json()["missing_sequences"] == [1]

    # Late arrival of seq 1 clears missing list and orders samples properly
    r1 = client.post(
        f"/recordings/{rec_id}/chunks",
        json={
            "device_id": "cs-c3-002",
            "sequence_number": 1,
            "start_timestamp_utc": "2026-12-14T10:00:05Z",
            "sample_rate_hz": 250,
            "samples_raw_adc": samples,
        },
        headers=auth_headers("alice"),
    )
    assert r1.status_code == 200
    assert r1.json()["missing_sequences"] == []

    ecg_out = client.get(f"/recordings/{rec_id}/ecg", headers=auth_headers("alice")).json()
    assert ecg_out["chunk_count"] == 3
    assert len(ecg_out["samples_raw_adc"]) == 3750

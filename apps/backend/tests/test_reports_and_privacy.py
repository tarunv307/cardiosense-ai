from conftest import auth_headers
from test_ecg_dsp import make_synthetic_ecg_adc


def test_pdf_csv_reports_and_dpdp_privacy(client):
    client.post(
        "/devices/register",
        json={"device_id": "cs-c3-rep"},
        headers=auth_headers("alice"),
    )
    rec = client.post(
        "/recordings",
        json={"device_id": "cs-c3-rep", "label": "Report Strip"},
        headers=auth_headers("alice"),
    ).json()
    rec_id = rec["id"]

    samples = make_synthetic_ecg_adc(bpm=68.0, duration_s=6.0, fs=250)
    client.post(
        f"/recordings/{rec_id}/chunks",
        json={
            "device_id": "cs-c3-rep",
            "sequence_number": 0,
            "start_timestamp_utc": "2026-12-14T10:00:00Z",
            "sample_rate_hz": 250,
            "samples_raw_adc": samples,
        },
        headers=auth_headers("alice"),
    )

    rep_list = client.get("/reports", headers=auth_headers("alice"))
    assert rep_list.status_code == 200
    assert len(rep_list.json()["reports"]) == 1

    pdf_resp = client.get(f"/reports/{rec_id}/pdf", headers=auth_headers("alice"))
    assert pdf_resp.status_code == 200
    assert pdf_resp.headers["content-type"] == "application/pdf"
    assert pdf_resp.content.startswith(b"%PDF-")

    csv_resp = client.get(f"/reports/{rec_id}/csv", headers=auth_headers("alice"))
    assert csv_resp.status_code == 200
    assert "raw_adc" in csv_resp.text

    # DPDP Consent, Export, Delete
    consent = client.post(
        "/privacy/consent",
        json={"accepted_dpdp_notice": True, "share_location_on_sos": False, "allow_caretaker_alerts": True},
        headers=auth_headers("alice"),
    )
    assert consent.status_code == 200

    export = client.get("/privacy/export", headers=auth_headers("alice"))
    assert export.status_code == 200
    assert rec_id in export.json()["data"]["recordings"]

    deleted = client.delete("/privacy/delete", headers=auth_headers("alice"))
    assert deleted.status_code == 200
    assert client.get("/recordings", headers=auth_headers("alice")).json()["recordings"] == []

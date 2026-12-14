from app.db.postgres import DeviceRow, PostgresBridge, RecordingRow, SosEventRow


def test_postgres_sqlalchemy_schema_initializes_cleanly(tmp_path):
    db_file = tmp_path / "cardiosense_test.db"
    bridge = PostgresBridge()
    assert bridge.init_if_configured(f"sqlite:///{db_file}") is True
    assert bridge.SessionLocal is not None

    with bridge.SessionLocal() as session:
        session.add(
            DeviceRow(
                device_id="cs-c3-pg1",
                user_id="alice",
                name="Chest Module",
                hardware_revision="ESP32-C3+AD8232+MPU6050",
                firmware_version="1.0.0",
            )
        )
        session.add(
            RecordingRow(
                id="rec_pg_1",
                user_id="alice",
                device_id="cs-c3-pg1",
                label="PG Test",
                source="DIRECT_BLE_LIVE",
                latest_bpm=71.5,
                signal_quality_score=92,
            )
        )
        session.add(
            SosEventRow(
                id="sos_pg_1",
                user_id="alice",
                trigger_type="FALL_DETECTED",
                status="CANCELLED",
                location_shared=False,
            )
        )
        session.commit()

        assert session.query(DeviceRow).count() == 1
        assert session.query(RecordingRow).count() == 1
        assert session.query(SosEventRow).count() == 1

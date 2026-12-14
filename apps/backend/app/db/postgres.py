"""Optional PostgreSQL persistence layer via SQLAlchemy.

Enabled when DATABASE_URL is configured (e.g. postgresql+psycopg2://...).
Complements Cloud Firestore for relational audit trails, recording indexes, and SOS logs.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import Boolean, DateTime, Float, Integer, String, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker

from app.config import get_settings


class Base(DeclarativeBase):
    pass


class DeviceRow(Base):
    __tablename__ = "devices"
    device_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(String(128), index=True)
    name: Mapped[str] = mapped_column(String(80))
    hardware_revision: Mapped[str] = mapped_column(String(64))
    firmware_version: Mapped[str] = mapped_column(String(32))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class RecordingRow(Base):
    __tablename__ = "recordings"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(String(128), index=True)
    device_id: Mapped[str] = mapped_column(String(64))
    label: Mapped[str] = mapped_column(String(100))
    source: Mapped[str] = mapped_column(String(32))
    latest_bpm: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    signal_quality_score: Mapped[int] = mapped_column(Integer, default=0)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class SosEventRow(Base):
    __tablename__ = "sos_events"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(String(128), index=True)
    trigger_type: Mapped[str] = mapped_column(String(32))
    status: Mapped[str] = mapped_column(String(32))
    location_shared: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class PostgresBridge:
    def __init__(self) -> None:
        self.engine = None
        self.SessionLocal = None

    def init_if_configured(self, override_url: Optional[str] = None) -> bool:
        db_url = override_url if override_url is not None else getattr(get_settings(), "database_url", "")
        if not db_url:
            return False
        self.engine = create_engine(db_url, pool_pre_ping=True)
        Base.metadata.create_all(bind=self.engine)
        self.SessionLocal = sessionmaker(bind=self.engine, autoflush=False, autocommit=False)
        return True


postgres_bridge = PostgresBridge()

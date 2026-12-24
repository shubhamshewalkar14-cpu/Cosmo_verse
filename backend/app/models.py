from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Integer, String, Float
from app.database import Base


def utcnow():
    return datetime.now(timezone.utc)


class UserAccount(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    display_name = Column(String(120), nullable=False, default="Explorer")
    created_at = Column(DateTime, default=utcnow)


class Bookmark(Base):
    __tablename__ = "bookmarks"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String(120), index=True, nullable=False, default="guest")
    object_id = Column(String(120), index=True, nullable=False)
    object_name = Column(String(200), nullable=False)
    category = Column(String(80), nullable=False, default="planet")
    created_at = Column(DateTime, default=utcnow)


class QuizAttempt(Base):
    __tablename__ = "quiz_attempts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String(120), index=True, nullable=False, default="guest")
    quiz_id = Column(String(120), nullable=False)
    score = Column(Integer, nullable=False)
    total = Column(Integer, nullable=False)
    percentage = Column(Float, nullable=False)
    created_at = Column(DateTime, default=utcnow)

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Bookmark, QuizAttempt
from app.schemas import BookmarkCreate, QuizResultCreate

router = APIRouter(prefix="/api/user", tags=["user"])


@router.get("/bookmarks")
def list_bookmarks(user_id: str = "guest", db: Session = Depends(get_db)):
    rows = db.query(Bookmark).filter(Bookmark.user_id == user_id).order_by(Bookmark.created_at.desc()).all()
    return {
        "items": [
            {
                "id": r.id,
                "object_id": r.object_id,
                "object_name": r.object_name,
                "category": r.category,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ]
    }


@router.post("/bookmarks", status_code=201)
def create_bookmark(payload: BookmarkCreate, db: Session = Depends(get_db)):
    existing = (
        db.query(Bookmark)
        .filter(Bookmark.user_id == payload.user_id, Bookmark.object_id == payload.object_id)
        .first()
    )
    if existing:
        return {"id": existing.id, "object_id": existing.object_id, "status": "already_exists"}
    row = Bookmark(
        user_id=payload.user_id,
        object_id=payload.object_id,
        object_name=payload.object_name,
        category=payload.category,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id, "object_id": row.object_id, "status": "created"}


@router.delete("/bookmarks/{bookmark_id}")
def delete_bookmark(bookmark_id: int, db: Session = Depends(get_db)):
    row = db.query(Bookmark).filter(Bookmark.id == bookmark_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Bookmark not found")
    db.delete(row)
    db.commit()
    return {"status": "deleted"}


@router.get("/quizzes")
def list_quiz_results(user_id: str = "guest", db: Session = Depends(get_db)):
    rows = db.query(QuizAttempt).filter(QuizAttempt.user_id == user_id).order_by(QuizAttempt.created_at.desc()).limit(25).all()
    return {
        "items": [
            {
                "id": r.id,
                "quiz_id": r.quiz_id,
                "score": r.score,
                "total": r.total,
                "percentage": r.percentage,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ]
    }


@router.post("/quizzes", status_code=201)
def submit_quiz_result(payload: QuizResultCreate, db: Session = Depends(get_db)):
    pct = round((payload.score / payload.total) * 100.0, 2)
    row = QuizAttempt(
        user_id=payload.user_id,
        quiz_id=payload.quiz_id,
        score=payload.score,
        total=payload.total,
        percentage=pct,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id, "percentage": pct, "status": "recorded"}

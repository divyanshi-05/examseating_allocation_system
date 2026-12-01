from sqlalchemy.exc import IntegrityError

from app.database import Base, SessionLocal, engine
from app.models import department, examination, student


def main():
    Base.metadata.create_all(bind=engine)
    try:
        with SessionLocal.begin() as db:
            if db.get(examination.ScheduleLock, 1) is None:
                db.add(examination.ScheduleLock(id=1))
    except IntegrityError:
        with SessionLocal() as db:
            if db.get(examination.ScheduleLock, 1) is None:
                raise
    print("Database tables created successfully")


if __name__ == "__main__":
    main()

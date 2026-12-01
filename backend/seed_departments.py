from sqlalchemy import select

from app.database import SessionLocal
from app.models.department import Department

DEPARTMENTS = {
    "BME": "Biomedical Engineering",
    "CE": "Civil Engineering",
    "CSE": "Computer Science and Engineering",
    "ECE": "Electronics and Communication Engineering",
    "EE": "Electrical Engineering",
    "EI": "Electronics and Instrumentation",
    "IP": "Industrial Production",
    "IT": "Information Technology",
    "ME": "Mechanical Engineering",
}


def main():
    with SessionLocal.begin() as db:
        existing = set(db.scalars(select(Department.code)))
        for code, name in DEPARTMENTS.items():
            if code not in existing:
                db.add(Department(code=code, name=name))


if __name__ == "__main__":
    main()

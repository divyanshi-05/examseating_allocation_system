from fastapi import File, HTTPException, UploadFile
from sqlalchemy.exc import IntegrityError
from app.schemas.student import StudentCreate
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.services.student_import import MAX_BYTES, import_students
from app.models.student import Student
from app.models.department import Department

router = APIRouter(
    prefix="/students",
    tags=["Students"]
)


@router.get("/")
def get_students(db: Session = Depends(get_db)):

    students = (
        db.query(Student)
        .join(Department)
        .order_by(Department.code, Student.enrollment_no)
        .all()
    )

    return [
        {
            "id": student.id,
            "enrollment_no": student.enrollment_no,
            "name": student.name,
            "email": student.email,
            "phone": student.phone,
            "semester": student.semester,
            "department_id": student.department_id,
            "department": student.department.name,
            "branch_code": student.department.code
        }
        for student in students
    ]
@router.post("/", status_code=201)
def create_student(
    student: StudentCreate,
    db: Session = Depends(get_db)
):
    existing_student = db.query(Student).filter(
        Student.enrollment_no == student.enrollment_no
    ).first()

    if existing_student:
        raise HTTPException(
            status_code=409,
            detail="Enrollment number already exists"
        )

    department = db.query(Department).filter(
        Department.id == student.department_id
    ).first()

    if not department:
        raise HTTPException(
            status_code=404,
            detail="Department not found"
        )

    new_student = Student(**student.model_dump())

    db.add(new_student)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Student record conflicts with existing data"
        )

    db.refresh(new_student)

    return {
        "message": "Student added successfully",
        "student_id": new_student.id,
        "enrollment_no": new_student.enrollment_no
    }
@router.post("/import", status_code=201)
def upload_students(file: UploadFile = File(...), db: Session = Depends(get_db)):
    return import_students(db, file.filename, file.file.read(MAX_BYTES + 1))


@router.get("/{student_id}")
def get_student(
    student_id: int,
    db: Session = Depends(get_db)
):
    student = db.query(Student).filter(
        Student.id == student_id
    ).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    return {
        "id": student.id,
        "enrollment_no": student.enrollment_no,
        "name": student.name,
        "email": student.email,
        "phone": student.phone,
        "semester": student.semester,
        "department_id": student.department_id,
        "department": student.department.name,
        "branch_code": student.department.code
    }
@router.put("/{student_id}")
def update_student(
    student_id: int,
    updated_data: StudentCreate,
    db: Session = Depends(get_db)
):
    student = db.query(Student).filter(
        Student.id == student_id
    ).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    duplicate = db.query(Student).filter(
        Student.enrollment_no == updated_data.enrollment_no,
        Student.id != student_id
    ).first()

    if duplicate:
        raise HTTPException(
            status_code=409,
            detail="Enrollment number already exists"
        )

    department = db.query(Department).filter(
        Department.id == updated_data.department_id
    ).first()

    if not department:
        raise HTTPException(
            status_code=404,
            detail="Department not found"
        )

    for key, value in updated_data.model_dump().items():
        setattr(student, key, value)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Student record conflicts with existing data"
        )

    db.refresh(student)

    return {
        "message": "Student updated successfully",
        "student_id": student.id
    }
@router.delete("/{student_id}")
def delete_student(
    student_id: int,
    db: Session = Depends(get_db)
):
    student = db.query(Student).filter(
        Student.id == student_id
    ).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    db.delete(student)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Student is linked to other records"
        )

    return {
        "message": "Student deleted successfully",
        "student_id": student_id
    }
import csv
from io import BytesIO, StringIO
from pathlib import Path
from xml.etree.ElementTree import ParseError
from zipfile import BadZipFile, ZipFile

from defusedxml.common import DefusedXmlException
from fastapi import HTTPException
from openpyxl import load_workbook
from openpyxl.utils.exceptions import InvalidFileException
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.models.department import Department
from app.models.student import Student
from app.schemas.student import StudentCreate

MAX_BYTES = 2 * 1024 * 1024
MAX_ROWS = 5000
REQUIRED = {"enrollment_no", "name", "semester", "department_code"}
OPTIONAL = {"email", "phone"}


def import_students(db, filename, data):
    suffix = Path(filename or "").suffix.lower()
    if suffix not in {".csv", ".xlsx"}:
        raise HTTPException(415, "Upload a CSV or XLSX file")
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "File exceeds 2 MiB")

    workbook = None
    try:
        if suffix == ".csv":
            rows = csv.reader(StringIO(data.decode("utf-8-sig"), newline=""), strict=True)
        else:
            with ZipFile(BytesIO(data)) as archive:
                if sum(entry.file_size for entry in archive.infolist()) > 20 * 1024 * 1024:
                    raise HTTPException(413, "Expanded workbook exceeds 20 MiB")
            workbook = load_workbook(BytesIO(data), read_only=True)
            sheet = workbook.worksheets[0]
            sheet.reset_dimensions()
            rows = sheet.values
        return validate_and_insert(db, iter(rows))
    except (
        ValueError, KeyError, IndexError, OSError, BadZipFile, InvalidFileException,
        csv.Error, ParseError, DefusedXmlException,
    ) as error:
        raise HTTPException(422, "Could not read the student file") from error
    finally:
        if workbook is not None:
            workbook.close()


def validate_and_insert(db, rows):
    headers = [str(value or "").strip().lower() for value in next(rows, ())]
    if not REQUIRED <= set(headers) <= REQUIRED | OPTIONAL or len(set(headers)) != len(headers):
        raise HTTPException(422, "Required columns: enrollment_no, name, semester, department_code. Optional: email, phone")

    departments = dict(db.execute(select(Department.code, Department.id)).all())
    errors = []
    students = []
    seen = set()
    for number, row in enumerate(rows, start=2):
        if number > MAX_ROWS + 1:
            raise HTTPException(413, "File exceeds 5,000 data rows")
        values = ["" if value is None else str(value).strip() for value in row]
        if not any(values):
            continue
        if any(values[len(headers):]):
            errors.append({"row": number, "message": "Unexpected extra cells"})
            continue
        fields = dict(zip(headers, values))
        code = fields.pop("department_code", "").upper()
        if code not in departments:
            errors.append({"row": number, "field": "department_code", "message": "Unknown department code"})
            continue
        fields["email"] = fields.get("email") or None
        fields["phone"] = fields.get("phone") or None
        try:
            student = StudentCreate(**fields, department_id=departments[code])
        except ValidationError as error:
            errors.extend(
                {"row": number, "field": issue["loc"][0], "message": issue["msg"]}
                for issue in error.errors()
            )
            continue
        enrollment = student.enrollment_no.casefold()
        if enrollment in seen:
            errors.append({"row": number, "field": "enrollment_no", "message": "Duplicate in file"})
        seen.add(enrollment)
        students.append((number, student))

    for offset in range(0, len(students), 500):
        batch = students[offset:offset + 500]
        enrollments = [student.enrollment_no for _, student in batch]
        existing = {
            value.casefold() for value in db.scalars(
                select(Student.enrollment_no).where(Student.enrollment_no.in_(enrollments))
            )
        }
        errors.extend(
            {"row": number, "field": "enrollment_no", "message": "Already exists"}
            for number, student in batch if student.enrollment_no.casefold() in existing
        )
    if errors:
        raise HTTPException(422, {"errors": sorted(errors, key=lambda error: error["row"])})
    if not students:
        raise HTTPException(422, "No student rows found")

    db.add_all(Student(**student.model_dump()) for _, student in students)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(409, "Import conflicts with database records. No students were imported.") from error
    return {"imported": len(students)}

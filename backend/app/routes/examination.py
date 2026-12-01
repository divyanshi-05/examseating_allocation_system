from datetime import timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import delete, func, inspect, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.department import Department
from app.models.examination import (
    Allocation, AllocationApproval, Exam, ExamSession, Registration, RFIDCard,
    Room, RoomSeat, ScheduleLock, Subject, VerificationLog,
)
from app.models.student import Student
from app.routes.auth import require_admin, require_device, utc_now
from app.schemas.examination import (
    AllocationInput, CardInput, ExamInput, RegistrationInput, RoomInput, ScanInput,
    SeatInput, SessionInput, SubjectInput,
)

admin = APIRouter(dependencies=[Depends(require_admin)])
device = APIRouter(dependencies=[Depends(require_device)], tags=["Verification"])
DB = Annotated[Session, Depends(get_db)]


def scheduling_write(db: DB):
    if db.scalar(select(ScheduleLock).where(ScheduleLock.id == 1).with_for_update()) is None:
        raise HTTPException(503, "Run init_db.py to initialize scheduling")
    return db


WriteDB = Annotated[Session, Depends(scheduling_write)]


def record(db, model, key):
    item = db.get(model, key)
    if item is None:
        raise HTTPException(404, f"{model.__name__} not found")
    return item


def values(item):
    data = {column.key: getattr(item, column.key) for column in inspect(type(item)).column_attrs}
    if isinstance(item, ExamSession):
        data["starts_at"] = item.starts_at.replace(tzinfo=timezone.utc)
        data["ends_at"] = item.ends_at.replace(tzinfo=timezone.utc)
    return data


def save(db, item=None):
    try:
        db.flush()
        result = values(item) if item is not None else None
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(409, "Record conflicts with existing or linked data") from error
    return result


def write(db, model, data, key=None):
    item = model(**data) if key is None else record(db, model, key)
    if key is None:
        db.add(item)
    else:
        for field, value in data.items():
            setattr(item, field, value)
    return save(db, item)


def remove(db, model, key):
    db.delete(record(db, model, key))
    save(db)
    return Response(status_code=204)


def listing(db, model):
    return [values(item) for item in db.scalars(select(model).order_by(model.id))]


@admin.get("/departments/", tags=["Departments"])
def departments(db: DB):
    return [values(item) for item in db.scalars(select(Department).order_by(Department.code))]


def register_crud(path, model, schema, tag, validate=None):
    # The shared CRUD behavior still exposes a distinct request schema in Swagger.
    def read_all(db: DB):
        return listing(db, model)

    def read_one(item_id: int, db: DB):
        return values(record(db, model, item_id))

    def create(payload: schema, db: WriteDB):
        data = validate(db, payload, None) if validate else payload.model_dump()
        return write(db, model, data)

    def update(item_id: int, payload: schema, db: WriteDB):
        record(db, model, item_id)
        data = validate(db, payload, item_id) if validate else payload.model_dump()
        return write(db, model, data, item_id)

    def delete_one(item_id: int, db: WriteDB):
        return remove(db, model, item_id)

    for method, suffix, handler, status in (
        ("GET", "/", read_all, 200),
        ("GET", "/{item_id}", read_one, 200),
        ("POST", "/", create, 201),
        ("PUT", "/{item_id}", update, 200),
        ("DELETE", "/{item_id}", delete_one, 204),
    ):
        admin.add_api_route(
            path + suffix, handler, methods=[method], status_code=status,
            name=f"{handler.__name__}_{model.__tablename__}", tags=[tag],
        )


def open_schedule(db, session_id):
    record(db, ExamSession, session_id)
    if db.get(AllocationApproval, session_id):
        raise HTTPException(409, "This session has approved allocations")


def validate_session(db, payload, key):
    if key is not None:
        open_schedule(db, key)
    data = payload.database_values()
    overlap = select(ExamSession.id).where(
        ExamSession.starts_at < data["ends_at"], ExamSession.ends_at > data["starts_at"],
    )
    if key is not None:
        overlap = overlap.where(ExamSession.id != key)
    if db.scalar(overlap.limit(1)):
        raise HTTPException(409, "Session overlaps an existing time slot. Use the same session for simultaneous exams.")
    return data


def validate_exam(db, payload, key):
    open_schedule(db, payload.session_id)
    record(db, Subject, payload.subject_id)
    if key is not None:
        previous = record(db, Exam, key)
        open_schedule(db, previous.session_id)
        if previous.session_id != payload.session_id and db.scalar(
            select(Registration.id).where(Registration.exam_id == key).limit(1)
        ):
            raise HTTPException(409, "Remove registrations before moving an exam")
    return payload.model_dump()


def validate_room(db, payload, key):
    if key is not None:
        count = db.scalar(select(func.count()).select_from(RoomSeat).where(RoomSeat.room_id == key))
        if count > payload.capacity:
            raise HTTPException(409, "Capacity is below the number of seats already configured")
    return payload.model_dump()


register_crud("/exam-sessions", ExamSession, SessionInput, "Exam sessions", validate_session)
register_crud("/subjects", Subject, SubjectInput, "Subjects")
register_crud("/exams", Exam, ExamInput, "Examinations", validate_exam)
register_crud("/rooms", Room, RoomInput, "Rooms", validate_room)


@admin.get("/rooms/{room_id}/seats", tags=["Rooms"])
def seats(room_id: int, db: DB):
    record(db, Room, room_id)
    return [
        values(item) for item in db.scalars(
            select(RoomSeat).where(RoomSeat.room_id == room_id).order_by(RoomSeat.label)
        )
    ]


@admin.post("/rooms/{room_id}/seats", status_code=201, tags=["Rooms"])
def add_seat(room_id: int, payload: SeatInput, db: WriteDB):
    room = record(db, Room, room_id)
    count = db.scalar(select(func.count()).select_from(RoomSeat).where(RoomSeat.room_id == room_id))
    if count >= room.capacity:
        raise HTTPException(409, "Room is at capacity")
    return write(db, RoomSeat, {"room_id": room_id, **payload.model_dump()})


@admin.delete("/rooms/{room_id}/seats/{seat_id}", status_code=204, tags=["Rooms"])
def delete_seat(room_id: int, seat_id: int, db: WriteDB):
    if record(db, RoomSeat, seat_id).room_id != room_id:
        raise HTTPException(404, "Seat not found in this room")
    return remove(db, RoomSeat, seat_id)


@admin.get("/exams/{exam_id}/registrations", tags=["Examinations"])
def registrations(exam_id: int, db: DB):
    record(db, Exam, exam_id)
    return [
        values(item) for item in db.scalars(
            select(Registration).where(Registration.exam_id == exam_id).order_by(Registration.id)
        )
    ]


@admin.post("/exams/{exam_id}/registrations", status_code=201, tags=["Examinations"])
def register_student(exam_id: int, payload: RegistrationInput, db: WriteDB):
    exam = record(db, Exam, exam_id)
    open_schedule(db, exam.session_id)
    record(db, Student, payload.student_id)
    return write(db, Registration, {
        "exam_id": exam.id, "session_id": exam.session_id, "student_id": payload.student_id,
    })


@admin.delete("/exams/{exam_id}/registrations/{registration_id}", status_code=204, tags=["Examinations"])
def unregister_student(exam_id: int, registration_id: int, db: WriteDB):
    registration = record(db, Registration, registration_id)
    if registration.exam_id != exam_id:
        raise HTTPException(404, "Registration not found in this exam")
    open_schedule(db, registration.session_id)
    db.execute(delete(Allocation).where(Allocation.registration_id == registration_id))
    return remove(db, Registration, registration_id)


def session_registrations(session_id):
    return select(Registration).where(Registration.session_id == session_id)


@admin.get("/exam-sessions/{session_id}/allocation-input", tags=["Allocations"])
def allocation_input(session_id: int, db: DB):
    session = record(db, ExamSession, session_id)
    rows = db.execute(
        session_registrations(session_id).add_columns(
            Student.enrollment_no, Student.semester, Department.code,
        ).join(Student, Student.id == Registration.student_id).join(Department)
        .order_by(Registration.id)
    )
    return {
        "session": values(session),
        "registrations": [
            {**values(registration), "enrollment_no": enrollment, "semester": semester,
             "year": (semester + 1) // 2, "department_code": code}
            for registration, enrollment, semester, code in rows
        ],
        "rooms": listing(db, Room),
        "seats": listing(db, RoomSeat),
    }


@admin.put("/exam-sessions/{session_id}/allocations", tags=["Allocations"])
def replace_allocations(session_id: int, payload: AllocationInput, db: WriteDB):
    open_schedule(db, session_id)
    expected = {item.id for item in db.scalars(session_registrations(session_id))}
    assigned = {item.registration_id for item in payload.assignments}
    seats = {item.seat_id for item in payload.assignments}
    if len(seats) != len(payload.assignments) or len(assigned) != len(payload.assignments):
        raise HTTPException(422, "Each registration and seat may appear only once")
    if expected != assigned:
        raise HTTPException(422, "Assign every registration for this session exactly once")
    existing_seats = set(db.scalars(select(RoomSeat.id)))
    if not seats <= existing_seats:
        raise HTTPException(422, "An assigned seat does not exist")
    db.execute(delete(Allocation).where(Allocation.session_id == session_id))
    db.add_all(Allocation(session_id=session_id, **item.model_dump()) for item in payload.assignments)
    save(db)
    return {"assigned": len(assigned)}


@admin.get("/exam-sessions/{session_id}/allocations", tags=["Allocations"])
def allocations(session_id: int, db: DB):
    record(db, ExamSession, session_id)
    rows = db.execute(
        select(Allocation, RoomSeat, Room, Registration)
        .join(RoomSeat, RoomSeat.id == Allocation.seat_id).join(Room)
        .join(Registration, Registration.id == Allocation.registration_id)
        .where(Allocation.session_id == session_id).order_by(Room.code, RoomSeat.label)
    )
    return {
        "approved": db.get(AllocationApproval, session_id) is not None,
        "assignments": [
            {**values(allocation), "room_code": room.code, "seat_label": seat.label,
             "student_id": registration.student_id, "exam_id": registration.exam_id}
            for allocation, seat, room, registration in rows
        ],
    }


@admin.put("/exam-sessions/{session_id}/allocation-approval", tags=["Allocations"])
def approve_allocations(session_id: int, db: WriteDB):
    record(db, ExamSession, session_id)
    if db.get(AllocationApproval, session_id):
        return {"approved": True}
    assigned = set(db.scalars(select(Allocation.registration_id).where(Allocation.session_id == session_id)))
    expected = {item.id for item in db.scalars(session_registrations(session_id))}
    if not expected or assigned != expected:
        raise HTTPException(409, "Complete every seat assignment before approval")
    write(db, AllocationApproval, {"session_id": session_id, "approved_at": utc_now()})
    return {"approved": True}


@admin.get("/exam-sessions/{session_id}/notification-recipients", tags=["Allocations"])
def notification_recipients(session_id: int, db: DB):
    session = record(db, ExamSession, session_id)
    if db.get(AllocationApproval, session_id) is None:
        raise HTTPException(409, "Approve the allocations before preparing notifications")
    rows = db.execute(
        select(Allocation.id, Student, Subject, Room, RoomSeat)
        .select_from(Allocation)
        .join(Registration).join(Student).join(Exam).join(Subject)
        .join(RoomSeat, RoomSeat.id == Allocation.seat_id).join(Room)
        .where(Allocation.session_id == session_id).order_by(Allocation.id)
    )
    return [
        {"allocation_id": allocation_id, "email": student.email, "name": student.name,
         "enrollment_no": student.enrollment_no, "subject": subject.name,
         "starts_at": session.starts_at.replace(tzinfo=timezone.utc),
         "ends_at": session.ends_at.replace(tzinfo=timezone.utc),
         "room": room.name, "room_code": room.code, "seat_label": seat.label}
        for allocation_id, student, subject, room, seat in rows
    ]


@admin.put("/rfid-cards/", tags=["Verification"])
def assign_card(payload: CardInput, db: WriteDB):
    record(db, Student, payload.student_id)
    current = db.get(RFIDCard, payload.uid)
    if current is not None and current.student_id != payload.student_id:
        raise HTTPException(409, "Remove the existing card association before reassignment")
    if current is not None:
        return values(current)
    return write(db, RFIDCard, payload.model_dump())


@admin.delete("/rfid-cards/{uid}", status_code=204, tags=["Verification"])
def remove_card(uid: str, db: WriteDB):
    return remove(db, RFIDCard, uid.upper())


@device.post("/verification/scans", tags=["Verification"])
def scan(payload: ScanInput, db: WriteDB):
    session = record(db, ExamSession, payload.session_id)
    record(db, Room, payload.room_id)
    now = utc_now()
    result = "inactive_session"
    allocation = seat = None
    if db.get(AllocationApproval, session.id) and session.starts_at <= now < session.ends_at:
        card = db.get(RFIDCard, payload.uid)
        result = "unknown_card" if card is None else "unassigned"
        if card is not None:
            row = db.execute(
                select(Allocation, RoomSeat).join(Registration).join(RoomSeat)
                .where(Allocation.session_id == session.id, Registration.student_id == card.student_id)
            ).one_or_none()
            if row is not None:
                allocation, seat = row
                result = "verified" if seat.room_id == payload.room_id else "wrong_room"
    log = VerificationLog(
        session_id=session.id, room_id=payload.room_id, scanned_at=now,
        allocation_id=allocation.id if allocation is not None else None, result=result,
    )
    db.add(log)
    seat_label = seat.label if result == "verified" else None
    saved_log = save(db, log)
    return {"result": result, "log_id": saved_log["id"], "seat_label": seat_label}


@admin.get("/verification/logs", tags=["Verification"])
def verification_logs(
    db: DB,
    session_id: int,
    after_id: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=500)] = 100,
):
    record(db, ExamSession, session_id)
    return [
        {**values(log), "scanned_at": log.scanned_at.replace(tzinfo=timezone.utc)}
        for log in db.scalars(
            select(VerificationLog)
            .where(VerificationLog.session_id == session_id, VerificationLog.id > after_id)
            .order_by(VerificationLog.id).limit(limit)
        )
    ]

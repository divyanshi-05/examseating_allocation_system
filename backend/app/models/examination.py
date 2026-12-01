from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, UniqueConstraint

from app.database import Base


class ExamSession(Base):
    __tablename__ = "exam_sessions"
    id = Column(Integer, primary_key=True)
    starts_at = Column(DateTime, nullable=False, unique=True)
    ends_at = Column(DateTime, nullable=False)


class Subject(Base):
    __tablename__ = "subjects"
    id = Column(Integer, primary_key=True)
    code = Column(String(30), nullable=False, unique=True)
    name = Column(String(150), nullable=False)


class Exam(Base):
    __tablename__ = "exams"
    __table_args__ = (UniqueConstraint("session_id", "subject_id"),)
    id = Column(Integer, primary_key=True)
    session_id = Column(ForeignKey("exam_sessions.id"), nullable=False)
    subject_id = Column(ForeignKey("subjects.id"), nullable=False)


class Room(Base):
    __tablename__ = "rooms"
    id = Column(Integer, primary_key=True)
    code = Column(String(30), nullable=False, unique=True)
    name = Column(String(150), nullable=False)
    capacity = Column(Integer, nullable=False)


class RoomSeat(Base):
    __tablename__ = "room_seats"
    __table_args__ = (UniqueConstraint("room_id", "label"),)
    id = Column(Integer, primary_key=True)
    room_id = Column(ForeignKey("rooms.id"), nullable=False)
    label = Column(String(30), nullable=False)


class Registration(Base):
    __tablename__ = "exam_students"
    __table_args__ = (
        UniqueConstraint("session_id", "student_id"),
        UniqueConstraint("exam_id", "student_id"),
    )
    id = Column(Integer, primary_key=True)
    session_id = Column(ForeignKey("exam_sessions.id"), nullable=False)
    exam_id = Column(ForeignKey("exams.id"), nullable=False)
    student_id = Column(ForeignKey("students.id"), nullable=False)


class Allocation(Base):
    __tablename__ = "allocations"
    __table_args__ = (UniqueConstraint("session_id", "seat_id"),)
    id = Column(Integer, primary_key=True)
    session_id = Column(ForeignKey("exam_sessions.id"), nullable=False)
    registration_id = Column(ForeignKey("exam_students.id"), nullable=False, unique=True)
    seat_id = Column(ForeignKey("room_seats.id"), nullable=False)


class AllocationApproval(Base):
    __tablename__ = "allocation_approvals"
    session_id = Column(ForeignKey("exam_sessions.id"), primary_key=True)
    approved_at = Column(DateTime, nullable=False)


class RFIDCard(Base):
    __tablename__ = "rfid_cards"
    uid = Column(String(20), primary_key=True)
    student_id = Column(ForeignKey("students.id"), nullable=False, unique=True)


class VerificationLog(Base):
    __tablename__ = "verification_logs"
    id = Column(Integer, primary_key=True)
    session_id = Column(ForeignKey("exam_sessions.id"), nullable=False)
    room_id = Column(ForeignKey("rooms.id"), nullable=False)
    allocation_id = Column(ForeignKey("allocations.id"), nullable=True)
    scanned_at = Column(DateTime, nullable=False)
    result = Column(String(24), nullable=False)


class Admin(Base):
    __tablename__ = "admins"
    id = Column(Integer, primary_key=True)
    username = Column(String(80), nullable=False, unique=True)
    password_hash = Column(String(255), nullable=False)


class AdminSession(Base):
    __tablename__ = "admin_sessions"
    token_hash = Column(String(64), primary_key=True)
    admin_id = Column(ForeignKey("admins.id"), nullable=False)
    expires_at = Column(DateTime, nullable=False)


class ScheduleLock(Base):
    __tablename__ = "schedule_lock"
    id = Column(Integer, primary_key=True)

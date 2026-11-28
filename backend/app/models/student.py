from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)

    enrollment_no = Column(
        String(30), unique=True, nullable=False
    )

    name = Column(String(150), nullable=False)
    email = Column(String(150), nullable=True)
    phone = Column(String(15), nullable=True)
    semester = Column(Integer, nullable=False)

    department_id = Column(
        Integer,
        ForeignKey("departments.id"),
        nullable=False
    )

    department = relationship("Department")
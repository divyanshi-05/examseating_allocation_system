from pydantic import BaseModel, Field
from typing import Optional


class StudentCreate(BaseModel):
    enrollment_no: str = Field(min_length=1, max_length=30)
    name: str = Field(min_length=1, max_length=150)
    email: Optional[str] = Field(default=None, max_length=150)
    phone: Optional[str] = Field(default=None, max_length=15)
    semester: int = Field(ge=1, le=8)
    department_id: int = Field(gt=0)
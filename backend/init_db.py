from app.database import Base, engine
from app.models.department import Department
from app.models.student import Student

Base.metadata.create_all(bind=engine)

print("Database tables created successfully")
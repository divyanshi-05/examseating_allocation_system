from getpass import getpass

from sqlalchemy.exc import IntegrityError

from app.database import SessionLocal
from app.models.examination import Admin
from app.routes.auth import password_hasher


def main():
    username = input("Admin username: ").strip().lower()
    password = getpass("Password: ")
    if not 1 <= len(username) <= 80 or not 12 <= len(password) <= 256:
        raise SystemExit("Use a username of 1–80 characters and a password of 12–256 characters.")
    if password != getpass("Repeat password: "):
        raise SystemExit("Passwords differ.")
    try:
        with SessionLocal.begin() as db:
            db.add(Admin(username=username, password_hash=password_hasher.hash(password)))
    except IntegrityError as error:
        raise SystemExit("Username already exists.") from error


if __name__ == "__main__":
    main()

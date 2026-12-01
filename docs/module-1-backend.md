# Module 1 backend

## Run locally

Use an existing MySQL database and keep its current `backend/.env`. For a new checkout, copy `backend/.env.example` to `backend/.env` and fill in the database settings. Use a separate database for testing with dummy students.

From `backend/` in the activated virtual environment, run:

```cmd
python -m pip install -r requirements.txt
python init_db.py
python seed_departments.py
python create_admin.py
python -m uvicorn app.main:app --reload
```

`init_db.py` creates the new tables alongside the existing departments and students. `seed_departments.py` inserts missing departments, preserving existing IDs and rows. Create the first admin interactively. Open Swagger at `http://127.0.0.1:8000/docs`.

Call `POST /auth/login` with `username` and `password`. Send the returned token as `Authorization: Bearer <token>` or paste the token into Swagger's **Authorize** dialog. Tokens expire after eight hours. `POST /auth/logout` revokes the current token. Existing student CRUD requests now require authorization. The default CORS origins match the local Vite development server. Set `FRONTEND_ORIGINS` to a comma-separated list for other deployments.

## Student import

Send one multipart field named `file` to `POST /students/import`. The endpoint accepts a UTF-8 CSV (with or without a BOM) or an XLSX workbook. It reads the first worksheet. Keep Excel enrollment and phone cells formatted as text to preserve leading zeros. The limit is 2 MiB and 5,000 rows after the header.

Required headers are `enrollment_no`, `name`, `semester`, and `department_code`. The optional headers are `email` and `phone`. Use `GET /departments/` to populate the department controls.

```csv
enrollment_no,name,semester,department_code,email,phone
IMPORT001,Sample Student,4,ECE,student@example.invalid,0012345678
```

A successful request returns HTTP 201 and `{"imported":1}`. Invalid data returns HTTP 422. For row errors the response shape is `{"detail":{"errors":[{"row":2,"field":"semester","message":"..."}]}}`. Row numbering includes the header. A row-level error rejects the entire file. A concurrent database conflict returns 409 and rolls back the import.

## Scheduling and allocation

1. Create records through `/exam-sessions/`, `/subjects/`, `/exams/`, and `/rooms/`. Each resource supports list, create, read, update, and delete. Supply session timestamps with an offset, for example `2027-01-15T09:00:00+05:30`. Exams held at the same time use the same session. The API rejects overlapping session windows.
2. Create numbered seats through `POST /rooms/{room_id}/seats` using `{"label":"A1"}`. The number of seats cannot exceed the room capacity.
3. Register students through `POST /exams/{exam_id}/registrations` using `{"student_id":1}`. A student can have one exam registration per session.
4. The backend or a trusted admin-side integration retrieves M2 input from `GET /exam-sessions/{id}/allocation-input`. It includes room and seat IDs and registrations with year and department. M2 applies the team’s seating-separation rules and returns registration/seat ID pairs.
5. Submit the complete assignment via `PUT /exam-sessions/{id}/allocations` with `{"assignments":[{"registration_id":1,"seat_id":1}]}`. Each registration and seat must be unique in the session, and all registrations must be assigned. Retrieve the result with GET on the same path.
6. Approve the final set via `PUT /exam-sessions/{id}/allocation-approval`. Approval locks the session's assignments and registration list. Use `GET /exam-sessions/{id}/notification-recipients` to retrieve subject, time, room, seat and student contact data for the SMTP service. A null email means the student has no address on record. Use `allocation_id` as the reference for tracking delivery.

## Verification and monitoring

Bind a card via `PUT /rfid-cards/` with `{"uid":"A1B2C3D4","student_id":1}`. UID encoding is uppercase hex without separators, with two digits per byte for 4-, 7-, or 10-byte UIDs. Remove a binding with `DELETE /rfid-cards/{uid}`.

Set `VERIFICATION_TOKEN` in `backend/.env` to a high-entropy value and use it as the bearer token on the RFID client. The device calls `POST /verification/scans` with `{"uid":"A1B2C3D4","session_id":1,"room_id":1}`. The API checks the approved allocation during the scheduled exam window. It records the result and returns a seat label only for `verified`. Other results are `unknown_card`, `unassigned`, `wrong_room`, and `inactive_session`.

The admin dashboard can poll `GET /verification/logs?session_id=1&after_id=0`. Set `after_id` to the last log ID processed and keep paging until no results remain. Both the SMTP integration and verification dashboard use admin-authenticated endpoints. Use HTTPS for bearer tokens outside local development.

The session, allocation, and RFID payloads are proposed contracts for review with the M2 and M3 teammates. The frontend, SMTP sender, seating engine, and firmware are maintained by their respective module owners.

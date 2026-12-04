# System Architecture

**Project:** Automated Examination Seating Allocation and Real-Time Student Verification System
**Institution:** SGSITS, Indore
**Academic Year:** 2026–27
**Document Status:** Working architecture baseline — proposed workflows are identified separately from inspected implementation

---

## 1. Purpose

This document describes the system's technical components, their boundaries, responsibilities, dependencies, and intended information flows. It also records the current implementation evidence available from the supplied local repository ZIP and the inspected remote backend branch.

The architecture separates component responsibilities and defines how they are expected to interact. It does not imply that every component or integration has already been implemented or tested.

## 2. Architecture Principles

1. **Separation of concerns:** Allocation, application services, persistence, user interaction, and device verification have distinct responsibilities.
2. **Defined interfaces:** Components exchange data through agreed APIs or data contracts rather than depending on one another's internal implementation.
3. **Backend-mediated access:** Frontend and embedded devices communicate with backend services; embedded devices do not connect directly to the database.
4. **Authoritative allocation state:** The application backend/database is intended to provide the current allocation used for verification.
5. **Configurable room geometry:** The algorithm should receive room and seat configuration as data instead of assuming that every room has an identical layout.
6. **Traceability:** Allocation changes and verification events should be recorded according to the final data-retention and audit requirements.
7. **Explicit status:** Implemented, planned, and proposed functionality must be distinguished in documentation and demonstrations.

## 3. Technical Architecture

The system consists of five technical components:

- Algorithm and Seating Allocation
- Backend
- Database
- Frontend
- Embedded Verification System

### 3.1 High-Level Component Diagram

```mermaid
flowchart TB
    Admin[Administrator / Faculty]
    UI[Frontend]
    API[Backend Services]
    DB[(Database)]
    ALG[Algorithm Module]
    RFID[RFID Reader and Embedded Device]

    Admin <--> UI
    UI <--> API
    API <--> DB
    API <--> ALG
    RFID <--> API
```

The diagram represents the intended logical architecture. It is not a deployment diagram and does not claim that all connections have been implemented.

### 3.2 Component Responsibilities

#### A. Algorithm and Seating Allocation

The Algorithm Module receives the required examination and room data through an agreed interface. It applies the approved allocation rules and returns seating results and validation information.

It is responsible for allocation logic, not for owning the application's API server, user interface, or persistent database implementation.

#### B. Backend

The Backend exposes application APIs and coordinates operations between the Frontend, Database, Algorithm Module, and Embedded System.

The inspected remote branch `feature/m1-backend` contains a FastAPI application with:

- `GET /`
- `GET /health`
- `GET /db-health`
- Student CRUD routes under `/students/`

The inspected source includes student and department models and a database session dependency. The Algorithm integration and RFID verification endpoints were not found in the inspected files. Runtime behaviour has not been verified.

#### C. Database

The Database provides persistent storage through the application's database layer.

The inspected backend source defines:

- `departments` table through the `Department` model.
- `students` table through the `Student` model.
- A foreign-key relationship from `students.department_id` to `departments.id`.

The inspected `init_db.py` imports these two models and calls SQLAlchemy `Base.metadata.create_all()`. This is a basic initial table-creation script; it is not a migration strategy.

The full schema for subjects, examinations, registrations, rooms, seats, allocations, verification events, and audit history was not present in the inspected backend files and remains to be designed or verified.

#### D. Frontend

The Frontend provides the administrative interface. It is intended to communicate with Backend APIs and should not connect directly to the database.

Planned user workflows include data management, allocation initiation, seating-plan viewing, authorised reallocation, and verification/attendance viewing.

#### E. Embedded Verification System

The Embedded System reads RFID cards and sends scan information to a backend verification service. The backend performs the allocation check and returns a decision. The device displays or signals the result.

The embedded device must not query or update the database directly.

## 4. Team Ownership

| Technical component | Owner(s) |
|---|---|
| Algorithm and Seating Allocation | Kedar |
| Backend | Sandali and Divyanshi |
| Database | Sandali and Divyanshi |
| Frontend | Sandali and Divyanshi |
| Embedded Verification System | Kanha and Mridul |

Kedar is the Team Leader and supervises overall project progress, coordination, and integration. This project-wide role does not change the implementation ownership shown above.

## 5. Core Data Flow

### 5.1 Seating Allocation Flow

Intended sequence:

1. An authorised user prepares or selects the examination data through the Frontend.
2. The Frontend sends the request to the Backend.
3. The Backend validates the request and retrieves the required records from the Database.
4. The Backend supplies a defined input dataset and configuration to the Algorithm Module.
5. The Algorithm Module validates the input and generates seating assignments.
6. The Algorithm Module returns allocation results and validation information to the Backend.
7. The Backend stores the accepted results through the Database layer.
8. The Frontend retrieves and displays the resulting room-wise and student-wise seating plans.

```mermaid
sequenceDiagram
    actor User as Administrator / Faculty
    participant UI as Frontend
    participant API as Backend
    participant DB as Database
    participant ALG as Algorithm

    User->>UI: Request seating allocation
    UI->>API: Submit allocation request
    API->>DB: Retrieve examination and room data
    DB-->>API: Validated source records
    API->>ALG: Send allocation input and constraints
    ALG-->>API: Allocation result and validation
    API->>DB: Store accepted allocation
    DB-->>API: Persistence result
    API-->>UI: Allocation status and result reference
    UI-->>User: Display seating plan
```

This is the intended workflow. The corresponding end-to-end integration was not present in the inspected source.

### 5.2 RFID Verification Flow

Intended sequence:

1. A student presents an RFID card to a room-associated device.
2. The device reads the card identifier.
3. The device sends the card identifier and device identifier to the Backend.
4. The Backend identifies the student and retrieves the current examination allocation.
5. The Backend compares the allocated room with the room associated with the device.
6. The Backend returns an accept/reject response.
7. The device provides feedback.
8. The Backend records the verification event according to the approved rules.

```mermaid
sequenceDiagram
    actor Student
    participant Device as RFID Device
    participant API as Backend Verification Service
    participant DB as Database

    Student->>Device: Present RFID card
    Device->>API: Send card ID and device ID
    API->>DB: Resolve student, device room, current allocation
    DB-->>API: Relevant records
    API->>API: Validate student and room assignment
    API-->>Device: Accept / reject response
    Device-->>Student: Provide feedback
    API->>DB: Record accepted/rejected event as configured
```

The precise event-recording rules and data fields must be defined in the API contract and approved workflow.

## 6. Proposed Entry/Exit Classification

The current proposal classifies accepted scans for a student in alternating order:

`ENTRY → EXIT → ENTRY → EXIT → ...`

Under this proposal:

- The first accepted scan is classified as `ENTRY`.
- The next accepted scan is classified as `EXIT`.
- A rejected wrong-room scan does not advance the sequence.
- A seating reallocation does not itself create an attendance event.

This is an inferred entry/exit state, not direct physical direction detection. A single reader at an entrance cannot independently determine whether a person physically entered or exited. Duplicate scans, missed scans, or out-of-order events may therefore cause an incorrect inferred state.

The final design needs an agreed strategy for duplicate scans, cooldowns, correction, and exceptional cases.

**Status:** Team proposal; pending guide approval and technical validation.

## 7. Faculty-Controlled Reallocation Flow

The proposed reallocation workflow is:

1. An authorised faculty member selects a student and the relevant examination.
2. The Frontend submits the requested new room/seat to the Backend.
3. The Backend validates the request and records the change through the Database layer.
4. The current allocation is updated.
5. The previous allocation is retained if required by the approved audit policy.
6. Subsequent verification checks use the current allocation.

A reallocation is an administrative operation and must not automatically be counted as an ENTRY or EXIT event.

The exact permissions, validation rules, history model, and API request/response format remain to be specified.

## 8. Data and Persistence Boundaries

- The Database is accessed through Backend application services.
- The Frontend communicates with the Backend and does not access database credentials.
- The Embedded System communicates with Backend verification APIs and does not access the Database directly.
- The Algorithm Module receives a defined input dataset and returns a defined result; the preferred integration method and serialization format remain to be agreed.
- The Backend/Database owners are responsible for persistence of accepted allocation results and application records.
- The Algorithm Module should not assume the internal SQLAlchemy model structure.

## 9. Current Implementation Evidence

This section records what was actually inspected.

### 9.1 Local `feature/algorithm-module` ZIP

The supplied local ZIP contains the top-level module directories:

- `backend/`
- `database/`
- `docs/`
- `frontend/`
- `notifications/`
- `seating_engine/`
- `verification/`

In the supplied ZIP, the module directories are placeholders containing `.gitkeep`; the ZIP does not contain an Algorithm implementation, Frontend implementation, or Embedded implementation.

The documentation files present were `PROJECT_OVERVIEW.md`, `MODULE_RESPONSIBILITIES.md`, `SYSTEM_ARCHITECTURE.md`, and `API_CONTRACT.md`.

### 9.2 Inspected remote `feature/m1-backend` branch

The inspected backend branch contains a FastAPI application, SQLAlchemy database setup, Department and Student models, a StudentCreate Pydantic schema, student CRUD routes, `init_db.py`, and `requirements.txt`.

The inspected Student model includes:

- `id`
- `enrollment_no`
- `name`
- `email`
- `phone`
- `semester`
- `department_id`

The Department model includes `id`, `name`, and `code`.

The inspected student routes provide list, create, retrieve-by-ID, update, and delete operations. The inspected source does not show examination subject registration, room/seat management, allocation persistence APIs, or RFID verification APIs.

**Evidence limitation:** This is source inspection only. No successful database connection, API runtime test, device test, or end-to-end integration test has been established by this review.

## 10. Integration Dependencies and Open Decisions

| Area | Required agreement / decision |
|---|---|
| Algorithm input | Exact student, subject, examination, academic-group, and room fields |
| Algorithm output | Exact allocation, seat-coordinate, validation, and error representation |
| Invocation | In-process library, service call, or another agreed integration method |
| Database schema | Subject, examination, registration, room, seat, allocation, event, and history entities |
| Room geometry | Configurable representation of columns/vectors, rows, and seats |
| Authentication | Roles and permissions for administrators, faculty, and devices |
| Device identity | Registration and mapping of device ID to examination room |
| Verification | Request format, response codes, duplicate handling, and event storage |
| Entry/exit | Whether alternating inference is acceptable and how errors are corrected |
| Reallocation | Authorization, validation, history, and effect on subsequent verification |
| Deployment | Hosting environment, network arrangement, and operational responsibilities |

## 11. Security and Data Handling Considerations

The final implementation should:

- Keep database credentials out of source control.
- Use environment-based configuration and a protected secrets process.
- Authenticate and authorize administrative and faculty operations.
- Authenticate or otherwise securely identify embedded devices.
- Validate all incoming API data.
- Avoid exposing unnecessary student personal information.
- Use synthetic or anonymised student records in public repositories and demonstrations.
- Define retention and access rules for examination and verification records.

These are architecture requirements to be addressed; this document does not claim that all are already implemented.

## 12. Related Documents

- `PROJECT_OVERVIEW.md` — project background, objectives, and scope.
- `MODULE_RESPONSIBILITIES.md` — team ownership and component responsibilities.
- `API_CONTRACT.md` — inspected API surface and proposed integration contracts.

---

**Document End**

*Revise this document when interfaces, approved requirements, implementation status, or deployment decisions change.*

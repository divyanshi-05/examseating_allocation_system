# Automated Examination Seating Allocation and Real-Time Student Verification System

**Institution:** Shri G. S. Institute of Technology and Science (SGSITS), Indore
**Academic Year:** 2026–27
**Project Type:** Major Project
**Document Status:** Working project overview — subject to requirement review and guide approval

---

## 1. Project Background

Preparing examination seating arrangements involves collecting student and examination information, distributing students across available rooms, assigning individual seats, and communicating the resulting arrangements to students and examination staff.

When these activities are performed manually, they can require considerable administrative effort. Errors may also occur when several departments, semesters, subjects, examination sessions, and room configurations must be considered together.

The project aims to develop a modular system for automated examination seating allocation and digital student verification. It is intended to support the preparation and management of seating arrangements and to provide a proposed RFID-based mechanism for checking students against their current allocations.

## 2. Problem Statement

The project addresses two related needs:

1. A systematic way to generate and manage examination seating arrangements while respecting room capacities and approved academic and seating constraints.
2. A digital process for checking whether a student is reporting to the examination room currently assigned to that student and for maintaining relevant verification records.

The final requirements, constraints, and operational procedures will be confirmed with the project guide and the institution.

## 3. Project Objectives

The objectives are to:

1. Develop an automated examination seating allocation algorithm.
2. Allocate students to available rooms and individual seats according to approved constraints.
3. Generate room-wise and student-wise seating information.
4. Reduce unnecessary fragmentation of subject groups across rooms, where this is an approved optimization objective.
5. Maintain student, examination, room, and seating-allocation information.
6. Provide an administrative interface for managing data and viewing seating arrangements.
7. Support authorised faculty-controlled changes to seating allocations.
8. Develop a digital student-verification mechanism.
9. Maintain verification and attendance-related records, subject to approval of the final workflow.
10. Build the system as separate components with defined integration interfaces.

## 4. System Components

The system is organised into five technical components. These components are grouped into three team ownership groups; ownership is described in `MODULE_RESPONSIBILITIES.md`.

### 4.1 Algorithm and Seating Allocation

The Algorithm Module is responsible for:

- Receiving the examination data required for allocation.
- Applying the approved academic, room, and seating constraints.
- Supporting room configurations and capacities supplied as data rather than assuming one universal layout.
- Assigning students to rooms and seats.
- Validating the generated allocation.
- Producing room-wise and student-wise allocation results.
- Reporting invalid, conflicting, or unallocated input records.

The algorithm's final mathematical model, constraints, optimization objectives, and input/output contract will be documented after the institutional requirements have been confirmed.

### 4.2 Backend

The Backend provides application services and APIs. The inspected backend branch currently contains a FastAPI application, health endpoints, and student CRUD routes. Further examination-related services and integration interfaces remain to be designed or implemented.

### 4.3 Database

The Database stores persistent application information. The inspected backend branch currently defines SQLAlchemy models for `Department` and `Student` and a basic database initialization script. The complete data model for examinations, subjects, rooms, allocations, verification events, and audit history has not yet been established in the inspected implementation.

Database development is owned by Sandali and Divyanshi together with Backend and Frontend development.

### 4.4 Frontend

The Frontend is intended to provide an administrative interface for authorised users. Planned functions include managing examination data, initiating allocation, viewing seating plans, and handling authorised allocation changes. The local algorithm branch inspected for this documentation contains only a frontend placeholder; the frontend implementation was not verified in that branch.

### 4.5 Embedded Verification System

The Embedded System is intended to use RFID technology and a Wi-Fi-enabled microcontroller to read student cards and communicate verification requests to backend services. The proposed hardware arrangement and operational workflow remain subject to technical validation and guide approval.

## 5. Proposed RFID-Based Verification and Attendance Workflow

The current team proposal is:

1. A verification device is installed at the entrance of each examination room.
2. A student presents a registered RFID card to the reader when passing through the monitored entrance.
3. The device sends the card identifier and device identifier to the backend.
4. The backend identifies the student and checks the student's current examination allocation.
5. The backend compares the allocated room with the room associated with the device.
6. The backend returns an accept/reject result, and the device provides feedback.
7. Accepted verification events are recorded for subsequent attendance processing.

### 5.1 Proposed Alternating Entry/Exit Classification

The current proposal classifies accepted scans in an alternating sequence for each student:

- First accepted scan: `ENTRY`
- Second accepted scan: `EXIT`
- Third accepted scan: `ENTRY`
- Fourth accepted scan: `EXIT`

Rejected scans are not intended to advance the sequence or change the student's attendance state.

This approach is a proposal, not a confirmed institutional requirement. A reader at a doorway does not independently establish physical direction; repeated or accidental scans may therefore produce an incorrect inferred state. The final design must address this limitation through an approved operational procedure and suitable safeguards.

**Approval status:** Pending project-guide review and technical validation.

## 6. Faculty-Controlled Seating Reallocation

The proposed system will allow authorised faculty members to change a student's current examination allocation when required.

The intended workflow is:

1. An authorised faculty member identifies the student and the reason for the change.
2. The authorised user records the new room and seat through the application.
3. The system stores the updated current allocation and, where required, retains the previous allocation for audit purposes.
4. The student reports to the newly assigned room.
5. The verification service checks the student against the current allocation.

A reallocation action is an administrative change; it is not itself an attendance event. The detailed permissions, audit fields, and history-retention rules remain to be specified.

## 7. High-Level Information Flow

The intended information flow is:

**Student and Examination Data → Backend/Database Services → Algorithm Module → Seating Allocation Results → Backend/Database → Frontend**

For verification:

**RFID Card → Embedded Device → Backend Verification Service → Current Allocation Lookup → Verification Result → Embedded Device**

Verification events are then stored by the application for attendance-related use.

The embedded device must communicate with backend services. It must not connect directly to the database.

## 8. Current Implementation Evidence and Status

The following status is based on inspection of the supplied local ZIP and the fetched remote backend branch. It is a source-code inspection, not runtime or end-to-end test evidence.

| Component | Evidence inspected | Status |
|---|---|---|
| Algorithm | Local branch contains a `seating_engine/` placeholder | Implementation not present in supplied ZIP |
| Backend | Remote `feature/m1-backend` contains FastAPI application and student CRUD routes | Source present; runtime not tested |
| Database | Remote backend branch contains `Student` and `Department` SQLAlchemy models and `init_db.py` | Basic schema present; broader project schema not verified |
| Frontend | Local branch contains a placeholder directory | Implementation not present in supplied ZIP |
| Embedded System | Local branch contains placeholders for related directories | Implementation not present in supplied ZIP |
| API integration | Student CRUD routes inspected; algorithm and device contracts not found | Integration contract pending |
| RFID attendance workflow | Described as a team proposal | Pending approval and validation |

The backend source inspected includes:

- `GET /`, `GET /health`, and `GET /db-health`
- `GET /students/`
- `POST /students/`
- `GET /students/{student_id}`
- `PUT /students/{student_id}`
- `DELETE /students/{student_id}`

The student model currently stores enrollment number, name, optional email and phone, semester, and department reference. The inspected implementation does not yet show examination-subject registration or an allocation API.

## 9. Scope and Pending Decisions

The project scope includes automated seating allocation, student and examination data management, room configuration, allocation display, authorised reallocation, and a proposed RFID-based verification workflow.

The following decisions require confirmation or further design:

- Final academic grouping and subject-compatibility rules.
- Final room geometry and seat representation.
- Allocation objectives and optimization priorities.
- Examination, subject, and student-registration data model.
- Database schema for rooms, seats, allocations, and allocation history.
- Algorithm-to-backend input/output interface.
- Authentication and authorization requirements.
- RFID device identity and communication protocol.
- Entry/exit inference, duplicate-scan handling, and manual correction procedure.
- Attendance rules and final guide-approved project scope.

No proposed feature should be represented as an approved institutional rule until it has been reviewed and accepted by the project guide.

## 10. Related Documents

- `MODULE_RESPONSIBILITIES.md` — team ownership and component responsibilities.
- `SYSTEM_ARCHITECTURE.md` — component boundaries, interactions, and data flows.
- `API_CONTRACT.md` — inspected API surface and proposed integration contracts.

---

**Document End**

*This document is a working overview. Update it when requirements, implementation status, or guide-approved decisions change.*

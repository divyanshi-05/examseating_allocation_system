# API and Module Integration Contract

**Project:** Automated Examination Seating Allocation and Real-Time Student Verification System
**Institution:** SGSITS, Indore
**Academic Year:** 2026–27
**Document Status:** Initial contract — existing backend routes are source-inspected; cross-module contracts are proposals pending agreement

---

## 1. Purpose

This document records:

1. The API routes observed in the inspected backend source.
2. The currently visible request and response fields for student operations.
3. The proposed integration boundaries between Backend, Algorithm, Frontend, and Embedded System.
4. The information that must be agreed before end-to-end integration.

This document does not claim that the inspected endpoints have been runtime-tested. Proposed interfaces are not implemented API guarantees.

## 2. Contract Status Labels

- **Inspected:** Present in the backend source reviewed for this project.
- **Proposed:** Suggested interface required for planned module integration; not confirmed as implemented.
- **Pending:** Details require agreement between component owners or project-guide approval.

## 3. Existing Backend API — Source-Inspected

The inspected remote branch is `feature/m1-backend`. Its FastAPI application includes the student router and the following application endpoints.

### 3.1 Health Endpoints

| Method | Path | Purpose | Status |
|---|---|---|---|
| GET | `/` | Returns a backend-running message | Inspected |
| GET | `/health` | Returns application health status | Inspected |
| GET | `/db-health` | Attempts a database `SELECT 1` check | Inspected |

These routes were read from source. Their runtime availability and deployment URL have not been verified.

### 3.2 Student Endpoints

| Method | Path | Purpose | Status |
|---|---|---|---|
| GET | `/students/` | List students, ordered by department code and enrollment number | Inspected |
| POST | `/students/` | Create a student | Inspected |
| GET | `/students/{student_id}` | Retrieve one student by database ID | Inspected |
| PUT | `/students/{student_id}` | Replace the supplied student fields for an existing student | Inspected |
| DELETE | `/students/{student_id}` | Delete a student | Inspected |

### 3.3 Student Creation / Update Request

The inspected `StudentCreate` schema defines the following fields:

| Field | Type | Validation in inspected schema |
|---|---|---|
| `enrollment_no` | string | Minimum 1, maximum 30 characters |
| `name` | string | Minimum 1, maximum 150 characters |
| `email` | string or null | Optional, maximum 150 characters |
| `phone` | string or null | Optional, maximum 15 characters |
| `semester` | integer | 1 through 8 |
| `department_id` | integer | Greater than 0 |

Illustrative request body based on those fields:

```json
{
  "enrollment_no": "SAMPLE-ENROLLMENT",
  "name": "Sample Student",
  "email": null,
  "phone": null,
  "semester": 3,
  "department_id": 1
}
```

This is an example only. The department ID must refer to a department that exists in the database.

The inspected `PUT` route uses the same `StudentCreate` schema, so all fields in that schema are required for the update request. It is not a partial-update contract.

### 3.4 Observed Student List / Detail Fields

The inspected list and detail routes return fields equivalent to:

| Field | Meaning |
|---|---|
| `id` | Student database ID |
| `enrollment_no` | Student enrollment number |
| `name` | Student name |
| `email` | Email, possibly null |
| `phone` | Phone, possibly null |
| `semester` | Semester number |
| `department_id` | Department database ID |
| `department` | Department name |
| `branch_code` | Department code |

The list route returns an array of these records. The detail route returns one record.

### 3.5 Observed Create / Update / Delete Results

The inspected source returns:

- Create: message, `student_id`, and `enrollment_no`.
- Update: message and `student_id`.
- Delete: message and `student_id`.

The source explicitly handles several cases:

- Duplicate enrollment number: HTTP 409.
- Department not found: HTTP 404.
- Student not found: HTTP 404.
- Database integrity conflict: HTTP 409.

Exact response bodies should be treated as source observations until covered by automated API tests.

## 4. Current Data Model Limitation

The inspected Student and Department models provide basic student and department data. The inspected source does not establish API contracts for:

- Subjects and subject codes.
- Examination sessions and timetables.
- Student examination registrations.
- Academic-group classifications.
- Examination rooms and seat geometry.
- Seating allocation requests and results.
- Allocation history and faculty reallocation.
- RFID device registration and verification events.

These data structures and APIs must be designed by the Backend/Database owners in coordination with the Algorithm and Embedded System owners.

## 5. Proposed Algorithm Integration Contract

**Status: Proposed — not found in the inspected backend source.**

The Backend and Algorithm owners must agree on the invocation mechanism, schema, validation rules, and error handling before implementation.

### 5.1 Proposed Input Information

The algorithm is expected to receive the minimum information required by the approved allocation model. Candidate data includes:

- Examination identifier and session.
- Student identifier and enrollment number.
- Required academic attributes.
- Subject and examination registration information.
- Academic-group classification, if used by approved rules.
- Available rooms and room configuration.
- Seat geometry and capacity.
- Approved hard constraints and configurable optimization parameters.

The exact field names, types, optionality, and nesting are pending. The Algorithm Module must not assume that the current Student CRUD response alone contains sufficient information for allocation.

### 5.2 Proposed Output Information

The algorithm is expected to return:

- A reference to the allocation run or request.
- Student-to-room assignments.
- Student-to-seat assignments.
- Room-wise seating information.
- Validation status and constraint violations, if any.
- Unallocated or rejected records with reasons, where applicable.

The exact output schema and coordinate convention are pending agreement.

### 5.3 Proposed Error Categories

The interface should distinguish at least:

- Invalid or incomplete input.
- Unknown student or examination reference.
- Missing subject registration data.
- Insufficient available capacity.
- Constraint conflict or infeasible allocation.
- Internal algorithm failure.

The final machine-readable error format is pending.

## 6. Proposed Allocation Persistence and Retrieval

**Status: Proposed — not found in the inspected backend source.**

The Backend/Database owners must define how accepted algorithm results are persisted and retrieved.

The contract should establish:

- Allocation-run identity.
- Examination/session reference.
- Student, room, and seat references.
- Current versus superseded allocation status.
- Creation time and responsible user/process.
- Validation outcome.
- Allocation history and reallocation linkage, if required.

The Algorithm Module returns allocation results; the Backend/Database layer is responsible for application-level persistence unless the team explicitly agrees on another boundary.

## 7. Proposed RFID Verification Contract

**Status: Proposed — not found in the inspected backend source.**

### 7.1 Device-to-Backend Request Information

A verification request is expected to identify:

- RFID card identifier or a protected representation of it.
- Device identifier.
- Event/request identifier or timestamp, if required by the agreed protocol.

The device must not send database credentials or connect directly to the database.

### 7.2 Backend Verification Responsibilities

The Backend should:

1. Identify the device and its configured room.
2. Resolve the RFID card to a registered student.
3. Retrieve the relevant examination and the student's current allocation.
4. Check whether the device room matches the current allocated room.
5. Apply the approved duplicate-scan and event-classification rules.
6. Return a clear verification decision.
7. Record the event according to the approved policy.

### 7.3 Proposed Response Information

The response should communicate:

- Accepted or rejected result.
- A machine-readable reason/status.
- A safe user-facing message or feedback code.
- Event classification, only if the final attendance workflow requires it.

Exact request and response schemas, status codes, authentication, retry rules, and timeout behaviour are pending.

## 8. Proposed Reallocation Contract

**Status: Proposed — not found in the inspected backend source.**

An authorised reallocation operation should identify:

- Examination/session.
- Student.
- New room and seat.
- Authorised user.
- Reason, if required by policy.

The service should validate the requested destination, update the current allocation, and retain history according to the approved audit policy.

A reallocation operation must not itself be treated as an RFID ENTRY or EXIT event.

## 9. Frontend Contract Boundary

The Frontend communicates with the Backend APIs. It should not access the database directly or call private database operations.

The Backend/Frontend owners must define the final API contracts for:

- Student and department management.
- Examination and subject management.
- Room configuration.
- Allocation initiation and result retrieval.
- Faculty-authorised reallocation.
- Verification and attendance views.

The student CRUD routes in Section 3 are the only relevant business APIs source-inspected for this document.

## 10. Contract Governance

Before an integration contract is treated as final, the relevant owners should agree on:

1. Endpoint or invocation name and version.
2. Request schema, including field names, types, constraints, and optionality.
3. Response schema and error format.
4. Authentication and authorization.
5. Idempotency and retry behaviour where applicable.
6. Validation responsibilities.
7. Ownership of persistence and audit records.
8. Test cases and compatibility expectations.

Any breaking interface change must be communicated to affected component owners and reflected in this document.

## 11. Open Decisions

| Decision | Responsible coordination | Status |
|---|---|---|
| Algorithm input schema | Kedar with Sandali and Divyanshi | Pending |
| Algorithm output schema | Kedar with Sandali and Divyanshi | Pending |
| Algorithm invocation method | Algorithm and Backend owners | Pending |
| Examination and subject data model | Sandali and Divyanshi, with algorithm requirements | Pending |
| Room and seat schema | Sandali and Divyanshi, with algorithm requirements | Pending |
| Allocation persistence and history | Sandali and Divyanshi | Pending |
| Device identity and verification API | Sandali and Divyanshi with Kanha and Mridul | Pending |
| Entry/exit classification and exception handling | Whole team; guide approval required | Pending |
| Authentication and authorization | Software owners, coordinated with team | Pending |

---

**Document End**

*This contract intentionally separates inspected student APIs from proposed cross-module interfaces. Update proposed sections only after the relevant owners agree on the final schemas and behaviour.*

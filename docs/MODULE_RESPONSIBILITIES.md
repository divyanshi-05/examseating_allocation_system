# Module Responsibilities

**Project:** Automated Examination Seating Allocation and Real-Time Student Verification System
**Institution:** SGSITS, Indore
**Academic Year:** 2026–27
**Document Status:** Team responsibility baseline — confirm any later changes with the team

---

## 1. Purpose

This document records the team's ownership structure and the responsibilities of the technical components. It distinguishes individual/team ownership from the system's technical architecture.

The project has five technical components:

1. Algorithm and Seating Allocation
2. Backend
3. Database
4. Frontend
5. Embedded Verification System

These components are organised into three team ownership groups.

## 2. Team and Ownership

| Team member | Project role | Ownership / responsibility |
|---|---|---|
| Kedar Modak | Team Leader | Algorithm Module; overall project supervision and coordination |
| Sandali | Module Developer | Backend, Database, and Frontend |
| Divyanshi | Module Developer | Backend, Database, and Frontend |
| Kanha | Module Developer | Embedded System |
| Mridul | Module Developer | Embedded System |

### 2.1 Ownership Groups

| Ownership group | Members | Scope |
|---|---|---|
| Algorithm and Project Supervision | Kedar Modak | Algorithm implementation; overall coordination, progress supervision, and cross-module integration oversight |
| Software Development | Sandali and Divyanshi | Backend, Database, and Frontend |
| Embedded System | Kanha and Mridul | RFID hardware, firmware, and device communication |

Kedar's team-lead role includes supervising overall project progress and coordinating integration. It does not transfer ownership of Backend, Database, or Frontend implementation from Sandali and Divyanshi.

## 3. Algorithm Module

**Owner:** Kedar Modak

### 3.1 Responsibilities

- Study and formalise examination seating requirements.
- Translate approved institutional rules into explicit algorithmic constraints.
- Design and implement the automated seating allocation algorithm.
- Support different examination-room capacities and seating configurations.
- Process the examination data supplied through the agreed integration interface.
- Apply approved subject, branch, semester, academic-group, and seating compatibility rules.
- Assign students to rooms and individual seats.
- Implement agreed allocation objectives and optimization criteria.
- Generate room-wise and student-wise seating results.
- Validate generated arrangements against hard constraints.
- Identify invalid input, conflicts, and unallocated students.
- Prepare test cases using synthetic or anonymised data.
- Define and document the algorithm's inputs, outputs, assumptions, and limitations.
- Coordinate with the Backend/Database owners on integration requirements.

### 3.2 Expected Inputs

The exact input schema is to be agreed with the Backend/Database owners. The algorithm is expected to require relevant data such as:

- Student identifiers and required academic attributes.
- Examination and subject information.
- Student examination registrations.
- Approved academic-group classifications.
- Room identifiers, capacities, and seating geometry.
- Approved allocation constraints and configuration parameters.

### 3.3 Expected Outputs

- Student-to-room assignments.
- Student-to-seat assignments.
- Room-wise seating plans.
- Student-wise seating details.
- Allocation validation results.
- A report of invalid, conflicting, or unallocated records, where applicable.

The final machine-readable format will be defined in `API_CONTRACT.md`.

## 4. Backend, Database, and Frontend

**Owners:** Sandali and Divyanshi

Sandali and Divyanshi jointly own the software-development work covering Backend, Database, and Frontend.

### 4.1 Backend Responsibilities

- Develop and maintain backend application services and APIs.
- Validate incoming application requests.
- Coordinate access to persistent data through the application's database layer.
- Provide the agreed interface for invoking the Algorithm Module.
- Provide services for retrieving and storing seating allocations.
- Provide verification services for embedded devices.
- Enforce agreed application rules and authorization checks.
- Return consistent responses and handle application errors.
- Maintain backend documentation and tests.

The inspected backend branch currently contains a FastAPI application, database connection setup, student and department models, student schemas, and student CRUD routes. This describes inspected source, not confirmed runtime behaviour.

### 4.2 Database Responsibilities

- Design and maintain the application's database schema.
- Define entities, attributes, relationships, keys, and integrity constraints.
- Store and retrieve student, department, subject, examination, room, allocation, and verification information as these are designed and implemented.
- Maintain consistency between current seating allocations and related records.
- Support authorised allocation changes and required history.
- Coordinate data requirements with the Algorithm Module and Embedded System.
- Manage database initialization, migrations, backups, and data integrity procedures as agreed by the team.

### 4.3 Frontend Responsibilities

- Develop and maintain the administrative user interface.
- Provide interfaces for managing relevant student, examination, and room information.
- Allow authorised users to initiate seating allocation.
- Display room-wise and student-wise seating arrangements.
- Support authorised faculty-controlled reallocation.
- Display relevant verification and attendance information.
- Present validation errors and operation status clearly.

## 5. Embedded Verification System

**Owners:** Kanha and Mridul

### 5.1 Responsibilities

- Design and assemble the RFID-based hardware.
- Develop microcontroller firmware.
- Read registered RFID card identifiers.
- Associate each device with its configured examination room.
- Communicate with backend verification services using the agreed protocol.
- Transmit the required card and device information.
- Receive and interpret backend verification responses.
- Provide appropriate visual and/or audible feedback.
- Handle connectivity and device-level errors.
- Test device operation and reliability.

The RFID device must communicate with backend services and must not access the database directly.

The exact hardware, communication protocol, and attendance workflow remain subject to technical validation and guide approval.

## 6. Shared Team Responsibilities

All team members are expected to:

- Follow the agreed project requirements and documented interfaces.
- Coordinate changes that affect another component.
- Keep implementation status and known limitations documented.
- Use version control responsibly and follow agreed branch and merge procedures.
- Test their own component before integration.
- Participate in integration testing and project demonstrations.
- Use synthetic or anonymised data in public repositories and shared test material.
- Obtain guide/team approval before treating proposed workflows as final institutional requirements.

Kedar, as Team Leader, coordinates overall progress, monitors cross-module dependencies, and supervises integration. Component owners remain responsible for implementation within their assigned areas.

## 7. Module Dependencies

| Component | Depends on | Provides |
|---|---|---|
| Algorithm | Agreed examination data, room configuration, and approved constraints | Validated seating allocation results |
| Backend | Database services and agreed interfaces to Algorithm and Embedded System | APIs, application services, orchestration, and verification decisions |
| Database | Data requirements from Backend, Algorithm, Frontend, and verification workflows | Persistent and consistent application records |
| Frontend | Backend APIs and agreed user workflows | Administrative interaction and presentation |
| Embedded System | Device configuration, network connectivity, and backend verification API | RFID scan and device information; user feedback |

The detailed data flow and interfaces are described in `SYSTEM_ARCHITECTURE.md` and `API_CONTRACT.md`.

## 8. Change and Coordination Rules

- A component owner should inform affected owners before changing a shared interface.
- Database schema changes must be coordinated with Backend and any component consuming the affected data.
- Algorithm input/output changes must be coordinated with Backend and documented.
- Device communication changes must be coordinated between Embedded System and Backend owners.
- Integration should use agreed, version-controlled contracts rather than undocumented assumptions.
- No component should directly access another component's private implementation details when a defined interface is available.

---

**Document End**

*This document records the corrected team ownership structure. Update it only when the team agrees to a responsibility change.*

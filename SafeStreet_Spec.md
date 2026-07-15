**WEB TECHNOLOGIES — COURSE PROJECT**

**SafeStreet**

AI-Powered Community Incident Reporting Platform

**Technologies Required**

React · NestJS · PostgreSQL · LLM AI API · WebSocket · JWT Auth

Intermediate Web Technologies · Full-Stack Track

# **1. Project Overview**

Municipalities drown in thousands of monthly infrastructure reports — potholes, broken lights, illegal dumping, flooding — arriving via email and phone with no structure, massive duplication, and no accountability for resolution. SafeStreet turns this chaos into a managed workflow with a map-based interface, real-time status updates, and AI-powered triage.

The challenge is geospatial: students must handle location data, map rendering, proximity-based duplicate detection, and hotspot prediction. The AI must operate on both text and structured location data simultaneously.

## **1.1 Learning Objectives**

- Store and query geospatial data using PostGIS or coordinate-based proximity queries

- Integrate a frontend mapping library (Leaflet.js) for incident pin display and reporting

- Implement AI-powered classification and routing with location as a first-class input

- Build a WebSocket-driven live status timeline for citizens

- Handle image upload as evidence attached to incident reports

## **1.2 Team Size & Duration**

- Team size: 3 – 5 students

- Submission: source code + report + live demo

# **2. Real-World Scenario**

## **2.1 Client Profile**

Al Rashid Municipality manages urban infrastructure for a city of 900,000 residents:

- 6 operational departments: Roads, Lighting, Sanitation, Parks, Drainage, and General

- ~3,200 incident reports per month arriving via phone hotline, email, and social media

- Average resolution time: 14 days (SLA target: 7 days for standard, 24h for critical)

- SLA breach rate: 40% — council facing public accountability pressure

## **2.2 Problems to Solve**

|                           |                                                                                                                |
|---------------------------|----------------------------------------------------------------------------------------------------------------|
| **Pain Point**            | **Detail**                                                                                                     |
| Duplicate overload        | 22% of all reports are duplicates of existing open incidents; each gets manually investigated                  |
| Wrong department routing  | 30% of reports are sent to the wrong department, adding 3–4 days of re-routing delay                           |
| Citizen communication gap | Citizens have no visibility once they submit a report; they call the hotline repeatedly for updates            |
| SLA tracking failure      | No automated escalation when an incident approaches its SLA deadline; managers discover breaches retroactively |
| No predictive maintenance | The municipality reacts to failures rather than predicting and preventing them                                 |

# **3. Core Application Modules**

## **3.1 Multi-Role Authentication**

Four roles: Citizen (submit reports, track status), Field Worker (view assigned incidents, update progress, mark resolved), Supervisor (manage worker assignments, override routing, view SLA dashboard), Admin (configuration, analytics, department management).

## **3.2 Incident Reporting**

- Citizens submit: title, free-text description, category, location (map pin or address), optional photo

- Location captured via browser Geolocation API or manual map pin on Leaflet map

- Incidents are assigned a unique reference number shown to the citizen for follow-up

- Submission triggers AI classification and duplicate check before creating the record

## **3.3 Map-Based Dashboard**

- Interactive Leaflet.js map displaying all open incidents as colour-coded pins by category

- Supervisors filter by: department, status, priority, date range

- Clicking a pin opens an incident detail panel without leaving the map

- Heatmap overlay shows incident density for the past 30 days

## **3.4 Department Routing & Assignment**

- AI routes incidents to departments; supervisors can override routing

- Supervisors assign incidents to specific field workers

- Worker receives a mobile-friendly view of their assigned incidents with map navigation

- Workers update status (En Route / On Site / Resolved) with optional resolution notes and photo

## **3.5 SLA Tracker**

- Each incident has an SLA deadline computed from priority (critical: 24h, high: 72h, standard: 7 days)

- NestJS cron job runs every hour; incidents within 20% of their SLA window are flagged amber

- Breached SLAs are flagged red and trigger supervisor WebSocket notification

- SLA compliance rate displayed on the admin dashboard per department and month

## **3.6 Citizen Follow-Up & Notifications**

- Citizens see a real-time status timeline for their submitted reports

- WebSocket broadcasts status changes to the reporting citizen immediately

- Automated resolution message sent when incident is closed

# **4. Required AI Integrations**

## **4.1 Incident Classifier & Router**

**AI Feature 1**

Classifies each new incident submission and routes it to the correct municipal department without human intervention.

- Input: citizen's title and description + location coordinates

- Output: incident category, responsible department, priority level (critical/high/standard), and a one-sentence classification rationale

- Classification result is stored and shown to supervisors who can override it

- Fallback: citizen is shown a category/department dropdown to complete manually

## **4.2 Duplicate Detector**

**AI Feature 2**

Before creating a new incident record, compares the submission against all open incidents within a 50-metre radius and of the same category.

- Input: new report description + coordinates + category + list of nearby open incidents (fetched by DB proximity query)

- Output: duplicate likelihood score (0–1) and the most likely matching existing incident

- Score \> 0.75: citizen is shown the existing incident and invited to add their report as supporting evidence instead of creating a new one

- Fallback: proximity query runs without AI; incidents within 50m of same category are flagged for manual review

## **4.3 Citizen Response Drafter**

**AI Feature 3**

When a field worker closes an incident, AI drafts a plain-language, empathetic update message for the citizen based on the resolution notes.

- Input: resolution notes entered by the worker + incident type + days since submission

- Output: a short (3–4 sentence) citizen-facing message acknowledging the issue, summarising what was done, and thanking them for reporting

- Worker reviews and sends the message; they can edit before sending

- Fallback: worker types the message manually using a plain text field

## **4.4 Hotspot Predictor (Bonus)**

**AI Feature 4 — Bonus**

Monthly analysis clustering historical incidents by location and type to predict next-month high-risk zones, enabling proactive maintenance scheduling.

- Input: 12 months of resolved incidents with coordinates, type, and resolution date

- Output: top 5 predicted hotspot grid cells for each incident category next month with confidence scores

- Results displayed as highlighted map zones on the admin dashboard

# **5. Technical Stack & Constraints**

|           |                                   |                                        |
|-----------|-----------------------------------|----------------------------------------|
| **Layer** | **Technology**                    | **Notes**                              |
| Frontend  | React 18 + TypeScript             | Vite, React Router v6, Axios           |
| State     | React Context + Zustand           | No Redux required                      |
| Backend   | NestJS + TypeScript               | Modular architecture, REST + WebSocket |
| ORM       | TypeORM or Prisma                 | Migrations required                    |
| Database  | PostgreSQL 15                     | Dockerised for local dev               |
| Auth      | JWT (Passport.js)                 | Access + refresh token pair            |
| Real-time | Socket.io via NestJS              | Rooms per role / user                  |
| AI        | OpenAI GPT-4o or Anthropic Claude | Via NestJS proxy — no direct FE calls  |
| API Docs  | Swagger (auto-generated)          | All endpoints documented               |
| Testing   | Jest + Supertest                  | Min. 60% controller coverage           |

## **5.1 Mandatory Constraints**

- The NestJS AI proxy module must sit between the React frontend and any LLM API. No API keys in frontend code.

- All secrets (DB credentials, AI API keys) must be stored in .env files. No hardcoding.

- At least one AI feature must gracefully degrade when the AI service is unavailable.

- All role-protected API routes must have Jest + Supertest integration tests.

- Swagger documentation must be auto-generated and accurate — not written by hand.

- Docker Compose file must bring up the database and backend with a single command.

# **6. Deliverables**

## **Deliverable 1 — System Design Document**

- Entity-relationship (ER) diagram covering all database entities

- API contract listing all endpoints, methods, request/response shapes

- React component tree showing major components and role-visibility

- AI integration architecture: prompt structure, context management, output handling

## **Deliverable 2 — NestJS Backend**

- All core modules implemented with full CRUD operations

- JWT authentication with role guards on all protected routes

- WebSocket gateway for real-time notifications

- AI proxy module routing all LLM requests

- Swagger docs auto-generated at /api

- Jest + Supertest tests with minimum 60% controller coverage

- Database migrations that run cleanly from scratch

## **Deliverable 3 — React Frontend**

- Role-based dashboards for all user types

- Protected routing with redirect-to-login for unauthenticated users

- AI-powered UI components integrated with backend proxy

- Real-time updates via WebSocket

- Admin analytics dashboard with at least four chart types

- Responsive layout (usable on tablet viewport)

## **Deliverable 4 — AI Integration Report**

- Full prompt templates used for each AI feature

- Explanation of context management strategy

- Description of fallback/degradation behaviour for each AI feature

- At least two prompt iterations documented with rationale

- One paragraph on data privacy implications of the AI features

## **Deliverable 5 — Live Demo & Reflection Report**

- 15-minute live demonstration of two complete end-to-end user flows

- Written reflection (1,500 – 2,000 words): three architectural decisions, tradeoffs, and what you would change

# **7. Grading Rubric**

|                                             |            |                                                                           |
|---------------------------------------------|------------|---------------------------------------------------------------------------|
| **Criterion**                               | **Weight** | **Key Indicators**                                                        |
| Backend architecture & API design           | 25%        | Module separation, guard correctness, Swagger coverage, test pass rate    |
| React frontend — UX & state management      | 20%        | Role-based routing, real-time updates, component design, responsiveness   |
| AI integration quality & prompt engineering | 25%        | All 3 mandatory AI features functional, prompt quality, fallback handling |
| Real-world problem coverage                 | 15%        | All core modules functional, data integrity, edge-case handling           |
| System design document                      | 10%        | ER diagram accuracy, API contract completeness, AI architecture clarity   |
| Demo & critical reflection                  | 5%         | Both flows completed live, reflection depth, honest tradeoff analysis     |
| Bonus: AI Feature 4                         | +5%        | Functional bonus AI service integrated into relevant role view            |

*Note: All team members are expected to contribute to all layers. Individual contribution will be assessed via Git commit history and a brief individual viva (5 minutes per student) during Demo Day.*

# **8. Academic Integrity & Use of AI Tools**

Students are permitted to use AI coding assistants (GitHub Copilot, Claude, ChatGPT) as development aids. However:

- All AI-generated code must be understood, reviewed, and documented by the team

- AI tools may not be used to write the reflection report or system design document

- Prompt templates submitted in the AI Integration Report must be your team's original work

- Any code copied verbatim from external sources must be cited in a comments block

*Plagiarism between teams will result in a zero for all parties involved. Viva questions are designed to verify individual understanding.*

*Good luck — build something you are proud of.*

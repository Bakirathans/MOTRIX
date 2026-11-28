# MOTRIX

**Your repair shop. Your voice. Your business memory.**

MOTRIX is a voice-first repair job and payment memory web application prototype designed for independent motorcycle mechanics and small repair shops in India.

---

## Features

- **Voice-First Job Logging (English & Tamil):** 1-tap **Speak English** (`en-IN`) and **Speak Tamil** (`ta-IN`) using the browser Web Speech API with automatic stop-on-silence, live interim transcript, and manual editing fallback.
- **Deterministic Command Understanding:** Detects `CREATE_JOB`, `SEARCH_JOB`, `CHECK_JOB_STATUS`, `CHECK_PENDING_PAYMENTS`, `CHECK_TODAY_PENDING_WORK`, and `UPDATE_JOB_STATUS` across English, Tanglish, and Tamil script (including `1k` / `1.5k` shorthand amounts and Tamil-to-Latin customer name matching).
- **Mandatory Confirmation & Safety:** Editable confirmation card before saving new jobs, uncertain-field highlighting, duplicate-submit protection, and multi-match disambiguation before updating job status.
- **Spoken Feedback:** Browser `speechSynthesis` replies with a **Stop Voice** control and visual response banner.
- **Desktop & Mobile App Views:** Independent full-height desktop sidebar + main scrolling, plus a **Mobile App View** switcher (`390px` phone preview on desktop, responsive full-screen on mobile) with a 5-position fixed bottom bar (**Home**, **Jobs**, **Voice**, **Payments**, **Settings**).
- **Themes & Settings:** **System**, **Light**, and **Dark** modes persisted in `localStorage`, plus editable shop profile and voice preferences.

---

## Architecture

```text
Browser (HTML5 / CSS3 / Vanilla JS + Web Speech API)
   │  fetch() JSON (CORS / Nginx /api proxy)
   ▼
Spring Boot 3.3.5 REST API (Java 21)
   ├── Controller Layer (HealthController, JobController, PaymentController)
   ├── Service Layer    (JobService, PaymentService, BigDecimal math)
   └── Repository Layer (Spring Data JPA + Hibernate SQLiteDialect)
   ▼
SQLite File Database (data/motrix.db)
```

---

## Technology Stack

- **Backend:** Java 21, Spring Boot 3.3.5 (Web, Data JPA, Validation, Test)
- **Database:** SQLite (`sqlite-jdbc` + `hibernate-community-dialects`)
- **Build:** Apache Maven
- **Frontend:** HTML5, CSS3 (Design Tokens), Vanilla JavaScript, Web Speech API, `speechSynthesis`
- **Packaging & Testing:** Docker, Docker Compose, Postman, JUnit 5 / MockMvc, Node `assert`

---

## Prerequisites

- **Local Run:** Java 21 (`JAVA_HOME`), Apache Maven 3.9+, Python 3 (or any static server for `frontend/`), Chrome or Edge for Web Speech API.
- **Docker Run:** Docker Desktop / Docker Engine + Docker Compose v2+.

---

## Local Setup Instructions

1. **Start the Spring Boot Backend:**
   ```bash
   cd backend
   mvn test
   mvn spring-boot:run
   ```
   Backend runs at `http://localhost:8080`.

2. **Serve the Frontend:**
   ```bash
   python -m http.server 5500 --directory frontend
   ```
   Open `http://localhost:5500` in Chrome or Edge.

---

## Docker Setup Instructions

1. Ensure Docker Desktop is running.
2. From the repository root, build and start both services:
   ```bash
   docker compose up --build
   ```
3. Access:
   - **Frontend UI:** `http://localhost:3000`
   - **Backend Health:** `http://localhost:8080/api/health`
4. Stop containers without losing data:
   ```bash
   docker compose down
   ```
   The `./data` directory is mounted to `/app/data` inside the backend container so `data/motrix.db` persists across container restarts.

---

## API Endpoint Documentation

| Method | Endpoint | Description | Success |
|---|---|---|---|
| `GET` | `/api/health` | Health & SQLite connectivity check | `200 OK` |
| `POST` | `/api/jobs` | Create repair job (validates amounts & fields) | `201 Created` |
| `GET` | `/api/jobs` | List all jobs sorted newest first | `200 OK` |
| `GET` | `/api/jobs?customerName=Kumar` | Case-insensitive customer search | `200 OK` |
| `GET` | `/api/jobs/{id}` | Retrieve single job (`404` if missing) | `200 OK` |
| `PUT` | `/api/jobs/{id}` | Update job fields / amounts / status | `200 OK` |
| `PATCH` | `/api/jobs/{id}/status` | Update `JobStatus` (`PENDING` / `IN_PROGRESS` / `COMPLETED`) | `200 OK` |
| `GET` | `/api/payments/pending` | Pending payment summary (excludes unknown totals) | `200 OK` |

---

## Postman Testing

1. Import [`postman/MOTRIX-Phase06.postman_collection.json`](postman/MOTRIX-Phase06.postman_collection.json) into Postman.
2. Ensure `baseUrl` is `http://localhost:8080`.
3. Run the collection using **Collection Runner** to verify all 10 requests and test assertions (`200`, `201`, `400`, `404`).

---

## SQLite Persistence

- **File path:** `data/motrix.db` (excluded from Git via `.gitignore`).
- **Schema management:** `spring.jpa.hibernate.ddl-auto=update` preserves existing records across restarts.
- **Automated tests:** Use isolated test databases in `backend/target/` so `data/bolbahi.db` is never overwritten by tests.

---

## Known & Browser Speech Limitations

- **Web Speech API:** Supported primarily in Chromium browsers (Google Chrome, Microsoft Edge) and requires internet connectivity for browser speech recognition.
- **Single-language recognition session:** Browser `SpeechRecognition` accepts one `lang` tag per session (`en-IN` or `ta-IN`), so BolBahi provides 1-tap **Speak English** and **Speak Tamil** buttons plus manual transcript editing fallback.
- **Rule-based NLU:** Handles core mechanic workflows and common Tamil/Tanglish/English patterns; arbitrary phrasing outside supported patterns falls back to manual editing.

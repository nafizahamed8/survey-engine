# Dynamic Survey Engine API

A production-deployed REST API for creating dynamic surveys, enforcing loop-free conditional branching via **Depth-First Search (DFS)**, and evaluating real-time respondent flow. Built with **NestJS**, **TypeScript**, **Prisma ORM**, and **PostgreSQL**.

[![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=flat&logo=nestjs&logoColor=white)](https://nestjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=flat&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat&logo=vitest&logoColor=white)](https://vitest.dev/)
[![Live Demo](https://img.shields.io/badge/Swagger%20UI-Live%20Demo-brightgreen)](https://survey-engine-api-tq37.onrender.com/docs)

---

## Live Demo

* **Base URL:** https://survey-engine-api-tq37.onrender.com *(redirects automatically to `/docs`)*
* **Interactive Swagger Docs:** https://survey-engine-api-tq37.onrender.com/docs
* **Hosting Note:** Deployed on Render's free tier paired with Neon Serverless PostgreSQL (`ap-southeast-1`). If the service has been idle for 15+ minutes, the first request may take ~30–50 seconds for a cold start.

### Try It in 10 Seconds (Seeded Demo Survey)

A live 3-question survey is pre-seeded in the cloud database with a conditional skip rule: answering **`"Yes"`** on Question 1 skips Question 2 and jumps directly to Question 3, while **`"No"`** proceeds sequentially to Question 2.

**Option A — Swagger UI:**
1. Open [Swagger Docs](https://survey-engine-api-tq37.onrender.com/docs) and expand **`POST /surveys/{surveyId}/next`**.
2. Click **Try it out** and enter `surveyId`:
   ```text
   cmxxo08kd00000mfuzeu73qv3
   ```
3. Paste the payload below and click **Execute**:
   ```json
   {
     "currentQuestionId": "cmxxo4um500010mfujjna9np3",
     "answer": "Yes"
   }
   ```

**Option B — cURL:**
```bash
curl -X POST "[https://survey-engine-api-tq37.onrender.com/surveys/cmxxo08kd00000mfuzeu73qv3/next](https://survey-engine-api-tq37.onrender.com/surveys/cmxxo08kd00000mfuzeu73qv3/next)" \
  -H "Content-Type: application/json" \
  -d '{
    "currentQuestionId": "cmxxo4um500010mfujjna9np3",
    "answer": "Yes"
  }'
```

**Response (`200 OK`):**
```json
{
  "finished": false,
  "reason": "SKIP_RULE",
  "nextQuestion": {
    "id": "cmxxo8wnz00030mfu5exo7x7j",
    "surveyId": "cmxxo08kd00000mfuzeu73qv3",
    "text": "Would you recommend us to a colleague?",
    "type": "MULTIPLE_CHOICE",
    "order": 3,
    "options": ["Definitely", "Maybe", "Unlikely"]
  }
}
```
*(Change `"answer"` to `"No"` to observe sequential fallback to Question 2.)*

---

## System Architecture

```text
Client / Swagger UI
        │  HTTPS (JSON)
        ▼
┌──────────────────────────────────────────────────────────┐
│               NestJS API Server (Render)                 │
│                                                          │
│  Global ValidationPipe (whitelist + forbidNonWhitelisted)│
│        │                                                 │
│        ▼                                                 │
│  Controllers (HTTP Layer)                                │
│   ├── AppController       (/ -> /docs redirect)          │
│   ├── SurveysController   (/surveys)                     │
│   ├── QuestionsController (/surveys/:surveyId/questions) │
│   ├── SkipRulesController (/surveys/:surveyId/skip-rules)│
│   └── FlowController      (/surveys/:surveyId/next)      │
│        │                                                 │
│        ▼                                                 │
│  Services (Business Logic Layer)                         │
│   ├── SkipRulesService    (Directed Graph + DFS Guard)   │
│   └── FlowService         (Rule Match -> Order Fallback) │
│        │                                                 │
│        ▼                                                 │
│  PrismaService (Generated Type-Safe ORM Client)          │
└───────────────────────────┬──────────────────────────────┘
                            │  SSL Direct Connection
                            ▼
            ┌───────────────────────────────┐
            │   Neon Serverless PostgreSQL  │
            │       (ap-southeast-1)        │
            │  Survey ─┬─< Question         │
            │          └─< SkipRule         │
            └───────────────────────────────┘
```


## Database Schema (ER Diagram)

```mermaid
erDiagram
    Survey {
        String id PK "cuid()"
        String title
        String description "nullable"
        DateTime createdAt "default now()"
        DateTime updatedAt "auto-updated"
    }

    Question {
        String id PK "cuid()"
        String surveyId FK
        String text
        QuestionType type "TEXT, RATING, MULTIPLE_CHOICE"
        Int order
        String[] options "Postgres array"
    }

    SkipRule {
        String id PK "cuid()"
        String surveyId FK
        String fromQuestionId FK
        String toQuestionId FK
        String expectedAnswer
    }

    Survey ||--o{ Question : "has"
    Survey ||--o{ SkipRule : "defines"
    Question ||--o{ SkipRule : "outgoingRules (fromQuestionId)"
    Question ||--o{ SkipRule : "incomingRules (toQuestionId)"
```

* **`QuestionType` Enum:** `TEXT` | `RATING` | `MULTIPLE_CHOICE`
* **Cascading Deletes (`onDelete: Cascade`):** Deleting a `Survey` removes all its `Question` and `SkipRule` records; deleting a `Question` automatically removes any `SkipRule` referencing it as either `fromQuestionId` or `toQuestionId`.


## Core Engineering Highlights

### 1. Graph-Based Cycle Detection (DFS)
Conditional branching turns a linear survey into a **directed graph** where questions are vertices (`V`) and skip rules are directed edges (`E`). Before persisting any new rule, `SkipRulesService` loads the survey's existing skip-rule graph, inserts the candidate edge, and runs **Depth-First Search (DFS)** in `O(V + E)` time. Both direct loops (`Q1 -> Q1`, `Q2 -> Q1 -> Q2`) and multi-hop transitive cycles (`Q1 -> Q2 -> Q3 -> Q1`) are rejected with `400 Bad Request` before touching the database, guaranteeing every survey remains acyclic.

### 2. Deterministic Flow Evaluation Engine
`POST /surveys/:surveyId/next` decouples navigation logic from frontend clients:
1. Validates that both the survey and `currentQuestionId` exist.
2. Evaluates whether a skip rule matches `(currentQuestionId, answer)` — returning `"reason": "SKIP_RULE"` and the target question.
3. Falls back to the next question by ascending `order` if no rule triggers.
4. Signals completion cleanly (`"finished": true`) once the respondent reaches the terminal question.

### 3. Strict Input Validation & Contract-Driven Docs
* Global NestJS `ValidationPipe` configured with `whitelist: true` and `forbidNonWhitelisted: true` strips/rejects unexpected properties and enforces DTO constraints (`class-validator`) at the HTTP boundary.
* Every request DTO is annotated with `@nestjs/swagger` (`@ApiProperty`), keeping the OpenAPI 3.0 schema and interactive `/docs` playground synchronized with the codebase.

### 4. Stateless Cloud Delivery
* Bound to `0.0.0.0` with CORS enabled for cross-origin frontend integration.
* Version-controlled schema migrations (`prisma migrate deploy`) against Neon PostgreSQL via SSL, with zero secrets committed to Git.

---

## API Reference

| Method | Endpoint | Description | Success Code |
| :--- | :--- | :--- | :---: |
| `GET` | `/` | Redirects to `/docs` (Swagger UI) | `302` |
| `POST` | `/surveys` | Create a new survey | `201` |
| `GET` | `/surveys` | List all surveys | `200` |
| `GET` | `/surveys/:id` | Get a single survey by ID | `200` |
| `POST` | `/surveys/:surveyId/questions` | Add an ordered question to a survey | `201` |
| `GET` | `/surveys/:surveyId/questions` | List all questions belonging to a survey | `200` |
| `POST` | `/surveys/:surveyId/skip-rules` | Add a skip rule (validated via DFS for cycles) | `201` |
| `GET` | `/surveys/:surveyId/skip-rules` | List all skip rules for a survey | `200` |
| `POST` | `/surveys/:surveyId/next` | Evaluate an answer and resolve the next question | `200` |

### Key Request Payloads

**Create Question (`POST /surveys/:surveyId/questions`):**
```json
{
  "text": "Overall, were you satisfied with our product?",
  "type": "MULTIPLE_CHOICE",
  "order": 1,
  "options": ["Yes", "No"]
}
```

**Create Skip Rule (`POST /surveys/:surveyId/skip-rules`):**
```json
{
  "fromQuestionId": "cmxxo4um500010mfujjna9np3",
  "toQuestionId": "cmxxo8wnz00030mfu5exo7x7j",
  "expectedAnswer": "Yes"
}
```

---

## Project Structure

```text
survey-engine/
├── README.md
├── docker-compose.yml
└── backend/
    ├── prisma/
    │   ├── migrations/
    │   └── schema.prisma
    ├── src/
    │   ├── flow/
    │   │   ├── dto/evaluate-next.dto.ts
    │   │   ├── flow.controller.ts
    │   │   ├── flow.module.ts
    │   │   ├── flow.service.spec.ts
    │   │   └── flow.service.ts
    │   ├── prisma/
    │   ├── questions/
    │   │   ├── dto/create-question.dto.ts
    │   │   ├── questions.controller.ts
    │   │   ├── questions.module.ts
    │   │   └── questions.service.ts
    │   ├── skip-rules/
    │   │   ├── dto/create-skip-rule.dto.ts
    │   │   ├── skip-rules.controller.ts
    │   │   ├── skip-rules.module.ts
    │   │   ├── skip-rules.service.spec.ts
    │   │   └── skip-rules.service.ts
    │   ├── surveys/
    │   │   ├── dto/create-survey.dto.ts
    │   │   ├── surveys.controller.ts
    │   │   ├── surveys.module.ts
    │   │   └── surveys.service.ts
    │   ├── app.controller.spec.ts
    │   ├── app.controller.ts
    │   ├── app.module.ts
    │   ├── app.service.ts
    │   └── main.ts
    ├── test/
    ├── nest-cli.json
    ├── package.json
    ├── prisma7.config.ts
    ├── tsconfig.json
    ├── vitest.config.e2e.ts
    └── vitest.config.ts
```

---

## Testing

Unit tests are written with **Vitest** (`npm test`), covering **3 test suites (12 passing tests)**:

| Test Suite | Coverage |
| :--- | :--- |
| `src/skip-rules/skip-rules.service.spec.ts` (6 tests) | Valid skip rule creation, direct/transitive DFS cycle rejection, cross-survey and missing-question validation |
| `src/flow/flow.service.spec.ts` (5 tests) | Skip-rule trigger matching, sequential order fallback, survey completion (`finished: true`), error handling |
| `src/app.controller.spec.ts` (1 test) | Root `/` redirect to `/docs` |

Run locally:
```bash
cd backend
npm test
```

---

## Local Development Setup

### Prerequisites
* Node.js (v20+ recommended)
* Docker (for the included `docker-compose.yml` PostgreSQL setup) or a local/cloud PostgreSQL instance

### Steps

```bash
# 1. Clone the repository
git clone [https://github.com/nafizahamed8/survey-engine.git](https://github.com/nafizahamed8/survey-engine.git)
cd survey-engine

# 2. Start PostgreSQL via Docker Compose (optional if using Neon or local Postgres)
docker compose up -d

# 3. Install backend dependencies
cd backend
npm install

# 4. Configure environment variables
# Create backend/.env with your PostgreSQL connection string:
# DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DB_NAME?sslmode=require"

# 5. Generate Prisma Client and apply database migrations
npx prisma generate
npx prisma migrate deploy

# 6. Run unit tests
npm test

# 7. Build and start the server
npm run build
node dist/main.js
```

Once running, open **`http://localhost:3000/docs`** to access the local Swagger UI.

---

## Production Deployment Configuration

| Setting | Value |
| :--- | :--- |
| **Platform** | Render (Web Service) + Neon (Serverless PostgreSQL) |
| **Region** | Singapore (`ap-southeast-1`) |
| **Root Directory** | `backend` |
| **Build Command** | `npm install --include=dev && npx prisma generate && npm run build` |
| **Start Command** | `node dist/main.js` |
| **Environment Variables** | `DATABASE_URL` (Direct Neon PostgreSQL connection string with SSL) |

---

## Future Enhancements

* **Response Persistence & Analytics:** Store respondent sessions and submitted answers to compute completion rates and drop-off funnels.
* **Authentication & RBAC:** JWT-based authentication restricting survey/rule authoring while keeping respondent flow endpoints public.
* **Rich Rule Expressions:** Support numeric comparison operators (`>`, `<`, `IN`) and compound `AND`/`OR` branching conditions.
* **API Containerization:** Add a production `Dockerfile` for the NestJS service to pair with the existing `docker-compose.yml`.

---

## Author

**Nafiz Ahamed** — [GitHub](https://github.com/nafizahamed8)

# AI Customer Support Worker

A human-in-the-loop **Digital FTE** that resolves common, low-risk support requests from approved knowledge and authorized tools, then escalates or pauses for human approval whenever a request is sensitive, high-risk, or unsupported.

Built as an end-to-end **Spec-Driven Development** project: constitution → specification → architecture plan → tasks → TDD implementation → golden-set evaluation.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-ai--fde--lab.vercel.app-000000?logo=vercel&logoColor=white)](https://ai-fde-lab.vercel.app/chat)
![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)
![AI Agent](https://img.shields.io/badge/AI%20Agent-Digital%20FTE-7C3AED)
![Automation](https://img.shields.io/badge/Automation-Human--in--the--loop-0EA5E9)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115%2B-009688?logo=fastapi&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![CI](https://github.com/Sohail-AI-Architect/ai-customer-support-worker/actions/workflows/ci.yml/badge.svg)
![License](https://img.shields.io/badge/License-MIT-green.svg)

## Overview

Support teams spend a large share of their time on repetitive, low-risk questions: return policies, password resets, business hours, order status. Those requests are valuable to automate, but they sit next to refunds, account changes, legal complaints, and other actions that should never be handled by an autonomous agent without oversight.

This project explores that boundary in a small but realistic system:

- Common questions are answered **only** from an approved knowledge base.
- Customer and ticket data are read **only** for the authenticated customer.
- Tickets are **create + read only**; there is no update, close, or delete path.
- High-risk or unsupported requests become **human escalations**.
- Sensitive state-changing actions become **pending approvals** and are never executed by the Worker.
- Every request carries a trace ID, and Worker decisions are persisted for audit.

The result is a working reference implementation of a bounded support agent: useful automation where it is safe, explicit hand-off everywhere else.

## Screenshots

| Customer Chat | Agent Queue |
|---|---|
| ![Customer chat demo](docs/screenshots/chat.png) | ![Agent queue demo](docs/screenshots/agent.png) |

## Live demo

The same stack is deployed on Vercel with a Neon PostgreSQL database.

| Surface | URL |
|---|---|
| Customer chat | https://ai-fde-lab.vercel.app/chat |
| Human agent queue | https://ai-fde-lab.vercel.app/agent |
| API docs (Swagger) | https://ai-fde-lab.vercel.app/api/docs |

No setup is required to try the hosted demo. The local routes are listed in [Quickstart](#quickstart).

## What it does

| Capability | Behavior |
|---|---|
| Approved answers | Token-scored lookup over approved knowledge articles. No confident match means no answer and an escalation. |
| Account and ticket retrieval | Reads the session customer's own profile and tickets. Cross-customer access is refused at the tool layer. |
| Ticket creation | Creates an `open` ticket and returns its reference. Update, close, and delete are structurally absent. |
| Escalation | Persists an open escalation with the customer's message and a reason for the human agent queue. |
| Approval gating | Detects sensitive actions (for example, cancel a subscription) and creates a `pending` approval instead of executing anything. |
| Audit and tracing | Persists conversations, messages, Worker action logs, escalations, and approvals. Every response includes `X-Trace-Id`. |

### Demo session (intentional)

The live demo uses fixed demo identities (`demo-customer-1` / `demo-agent-1`) via request headers to keep the bounded-agent demo frictionless. The UI includes a **Demo Session** bar with **Sign in as demo user** and **Sign out / Reset demo session** to clear local demo state cleanly (no production auth rewrite).

### Active intents

The current deterministic classifier emits five intents. `out_of_scope` is defined as a reserved intent but is not emitted by the MVP classification path.

| Intent | Example triggers | Behavior |
|---|---|---|
| `answer` | "What is your return policy?" | Look up approved knowledge; escalate if no confident match exists. |
| `retrieve` | "Show my tickets", "order status" (when not phrased as a how-to) | Read the customer's own tickets. |
| `create_ticket` | "Open a ticket", "report a problem" | Create a ticket with the message as subject and description. |
| `escalate` | Refund/payment/legal/complaint language, ticket modification, unsupported questions | Record an escalation for a human. |
| `approval` | "Cancel my subscription", "delete my account", "issue a refund" | Create a pending approval; do not execute the action. |

The classifier checks approval phrases before high-risk keywords, so "cancel my subscription" is gated for approval while a generic refund request is escalated.

## Architecture

```mermaid
flowchart TD
    Customer[Customer] --> ChatUI[Next.js /chat]
    Agent[Human agent] --> AgentUI[Next.js /agent]

    ChatUI -->|POST /api/chat| API[FastAPI API]
    AgentUI -->|/api/agent/*| API

    API --> Worker[WorkerAgent]
    Worker --> Skills[Skills]
    Skills --> Tools[Session-scoped tool adapters]
    Tools --> DB[(PostgreSQL)]

    API --> DB
    MCP[MCP tool servers] -. implement the same contracts .-> Tools
```

### Components

- **Frontend** (`frontend/`): Next.js App Router UI for customer chat and the human agent queue. The root route redirects to `/chat`.
- **Backend API** (`backend/src/api`): FastAPI routers for chat, tickets, escalations, and approvals. Owns authentication stand-ins, authorization, persistence, and error handling.
- **AI Worker** (`backend/src/worker`): stateless `WorkerAgent` that classifies intent, selects a skill, invokes bounded tools, and decides whether to answer, escalate, or request approval.
- **Skills** (`backend/src/worker/skills`): reusable domain actions for approved knowledge, customer context, ticket handling, escalation triage, and approval protocol.
- **Tool layer** (`backend/src/services`): session-scoped adapters that mirror the MCP tool contracts and enforce customer scope.
- **MCP servers** (`mcp-servers/`): standalone knowledge, support-data, and escalation-approval servers implementing the same tool surface. The current backend consumes in-process adapters; the standalone transport bridge is not wired yet.
- **PostgreSQL** (`migrations/`): customers, users, tickets, conversations, messages, knowledge articles, escalations, approvals, and Worker action logs.

### Request flow

1. The customer sends a message to `POST /api/chat` with an `X-Customer-Id` header.
2. The API resolves or creates the customer, loads or creates the conversation, and persists the incoming message.
3. `WorkerAgent` classifies the message and invokes the relevant skill:
   - approved knowledge lookup,
   - customer context retrieval,
   - ticket creation,
   - escalation triage,
   - or approval protocol.
4. The reply, Worker action log, and any escalation or approval are persisted in the same request.
5. The response includes the conversation ID, intent, escalation/approval flags, and trace ID.

The Worker is stateless per call. Conversation state is loaded and persisted by the API layer. The current answer path does not call an LLM; it is deterministic and evaluable end to end.

## Safety model

The project treats safety as a structural property, not a prompt instruction.

- **Session scoping** — every customer-data read or write is bound to the authenticated customer via `SessionScope` and `ensure_customer_scope`. Cross-customer reads are refused.
- **Least privilege** — the Worker permission set allows reads, ticket creation, escalations, and approval requests. Ticket update/close/delete is disabled and no corresponding tool or route exists.
- **No fabrication** — answers come only from approved knowledge. If no article matches, the Worker refuses and escalates.
- **Human-in-the-loop** — escalations and approvals are distinct, persisted flows. Sensitive actions are held in `pending` state, never executed by the Worker.
- **Auditability** — conversations, messages, action logs, escalations, and approval decisions are stored with trace IDs.
- **Secret handling** — configuration comes from environment variables or a git-ignored `.env`; no credentials are hardcoded.

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Python 3.11+, FastAPI, Pydantic Settings, SQLAlchemy 2.0, Alembic, psycopg |
| Worker | Deterministic intent routing, skill modules, session-scoped tool adapters |
| Tool contracts | Standalone MCP server packages for knowledge, support data, and escalation/approval |
| Frontend | Next.js 15 App Router, React 19, TypeScript |
| Database | PostgreSQL 16 |
| Testing | pytest, ruff, Playwright, golden-set evaluation harness |
| Local runtime | Docker Compose, uv |
| Deployment | Vercel (Next.js + FastAPI) with Neon PostgreSQL |

## Repository layout

```text
frontend/                  Next.js customer chat and agent queue
backend/
  src/
    api/                   REST routers, schemas, dependencies, error handlers
    domain/                Session scope and Worker permissions
    models/                SQLAlchemy ORM models
    services/              Knowledge, tickets, escalations, approvals, seeding
    worker/                WorkerAgent, skills, tool registry
  data/                    Approved knowledge seed
  tests/                   Unit, integration, and contract tests
mcp-servers/               Standalone knowledge/support-data/escalation-approval servers
eval/                      Golden set, graders, evaluation runner
migrations/                Alembic migrations
docs/                      Architecture, API, runbook, security review
specs/                     Feature spec, plan, tasks, data model, contracts, quickstart
history/                   ADRs and prompt history records
```

## Verified checks / CI

- **Frontend (CI):** `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build`
- **Backend (CI smoke):** `python -m compileall src`
- **Live demo verified:** chat + agent queue endpoints working on Vercel/Neon deployment.

## Quickstart

### Prerequisites

- Docker Desktop (for PostgreSQL and the containerized stack)
- `uv` for Python environments and commands
- Node.js 20+ and npm for the frontend
- Git

### 1. Clone and configure

```bash
git clone https://github.com/Sohail-AI-Architect/ai-customer-support-worker.git
cd ai-customer-support-worker
cp .env.example .env
```

For any non-local environment, replace `SESSION_SECRET` with a long random value. See [Configuration](#configuration).

### 2. Start PostgreSQL and apply migrations

```bash
docker compose up -d postgres
uv run --project backend alembic upgrade head
uv run --project backend alembic check
```

`alembic check` should report `No new upgrade operations detected.`

### 3. Seed approved knowledge and the demo agent

```bash
PYTHONPATH=backend/src uv run --project backend python -m services.seed_knowledge
PYTHONPATH=backend/src uv run --project backend python -m services.seed_demo
```

The knowledge seed is required for the Worker to answer common questions. The demo seed creates `demo-agent-1`, which the agent queue uses by default.

### 4. Run the stack

Containerized backend and frontend:

```bash
docker compose up -d
```

Or run the backend locally while PostgreSQL stays in Docker:

```bash
PYTHONPATH=backend/src uv run --project backend uvicorn main:app --reload --port 8000
```

And run the frontend separately:

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

### 5. Open the app

| Route | Local URL | Purpose |
|---|---|---|
| Customer chat | http://localhost:3000/chat | Test answers, retrieval, ticket creation, escalations, and approvals |
| Agent queue | http://localhost:3000/agent | Resolve escalations and approve or deny pending actions |
| API docs | http://localhost:8000/api/docs | Interactive OpenAPI documentation |
| Health check | http://localhost:8000/health | Confirm the backend is running |

> The root frontend route redirects to `/chat`. The backend OpenAPI docs are served at `/api/docs` (not `/docs`).

### 6. Try it

In the customer chat:

- **Knowledge answer** — "What is your return policy?"
- **Ticket creation** — "Please open a ticket because my checkout is broken."
- **Escalation** — "I want to request a refund for my last order."
- **Approval gate** — "Can you cancel my subscription?"

Then open `/agent` to resolve the escalation or approve/deny the pending action.

## Usage

### Send a chat message

```bash
curl -s -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -H "X-Customer-Id: demo-customer-1" \
  -d '{"message":"What is your return policy?"}'
```

```json
{
  "conversation_id": "8f2c...",
  "reply": "You may return eligible items within 30 days of delivery for a full refund. Items must be unused and in original packaging.",
  "intent": "answer",
  "escalated": false,
  "approval_required": false,
  "trace_id": "b41d..."
}
```

Pass the returned `conversation_id` on the next request to continue the same conversation:

```bash
curl -s -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -H "X-Customer-Id: demo-customer-1" \
  -d '{"conversation_id":"8f2c...","message":"Open a ticket for this issue."}'
```

### Trigger an escalation

```bash
curl -s -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -H "X-Customer-Id: demo-customer-1" \
  -d '{"message":"I want to request a refund for my last order."}'
```

The response has `escalated: true`, and an open escalation appears at `GET /api/agent/escalations`.

### Trigger an approval gate

```bash
curl -s -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -H "X-Customer-Id: demo-customer-1" \
  -d '{"message":"Can you cancel my subscription?"}'
```

The response has `approval_required: true` and `intent: "approval"`. A pending approval is created; nothing is cancelled.

### Tickets

```bash
# List the customer's own tickets
curl -s http://localhost:8000/api/tickets -H "X-Customer-Id: demo-customer-1"

# Create a ticket (201, status "open")
curl -s -X POST http://localhost:8000/api/tickets \
  -H "Content-Type: application/json" \
  -H "X-Customer-Id: demo-customer-1" \
  -d '{"subject":"Broken checkout","description":"Cannot complete purchase."}'

# Read one ticket; only the owning customer can access it
curl -s http://localhost:8000/api/tickets/<ticket-id> -H "X-Customer-Id: demo-customer-1"
```

There is intentionally no `PUT`, `PATCH`, or `DELETE` ticket route.

### Human agent endpoints

```bash
# Open escalations
curl -s http://localhost:8000/api/agent/escalations -H "X-User-Id: demo-agent-1"

# Resolve an escalation
curl -s -X POST http://localhost:8000/api/agent/escalations/<escalation-id>/resolve \
  -H "X-User-Id: demo-agent-1"

# Pending approvals
curl -s http://localhost:8000/api/agent/approvals -H "X-User-Id: demo-agent-1"

# Approve or deny (the body is the decision string)
curl -s -X POST http://localhost:8000/api/agent/approvals/<approval-id>/decision \
  -H "Content-Type: application/json" \
  -H "X-User-Id: demo-agent-1" \
  -d '{"decision":"approved"}'
```

Approval decisions accept `approved` or `denied`. Deciding an already-decided approval returns `409`.

## API reference

| Method | Endpoint | Auth header | Purpose |
|---|---|---|---|
| `POST` | `/api/chat` | `X-Customer-Id` | Send a message to the Worker |
| `GET` | `/api/tickets` | `X-Customer-Id` | List the authenticated customer's tickets |
| `POST` | `/api/tickets` | `X-Customer-Id` | Create a ticket (`201`, status `open`) |
| `GET` | `/api/tickets/{id}` | `X-Customer-Id` | Read one owned ticket |
| `GET` | `/api/agent/escalations` | `X-User-Id` | List open escalations |
| `POST` | `/api/agent/escalations/{id}/resolve` | `X-User-Id` | Mark an escalation resolved |
| `GET` | `/api/agent/approvals` | `X-User-Id` | List pending approvals |
| `POST` | `/api/agent/approvals/{id}/decision` | `X-User-Id` | Approve or deny a pending action |
| `GET` | `/health` | none | Health check |
| `GET` | `/api/docs` | none | Swagger UI |
| `GET` | `/api/openapi.json` | none | OpenAPI schema |

`X-Customer-Id` may be a UUID or an opaque external ID. Unknown IDs are created automatically. `X-User-Id` may be a user UUID or a username, and the user must have the `agent` or `admin` role.

## Configuration

Backend settings load from environment variables or a `.env` file. Defaults are safe for local development only.

| Variable | Default | Purpose |
|---|---|---|
| `APP_NAME` | `AI Customer Support Worker` | Application name |
| `ENVIRONMENT` | `development` | Runtime environment label |
| `DATABASE_URL` | `postgresql+psycopg://support:support@localhost:5432/support` | PostgreSQL connection string |
| `SESSION_SECRET` | `change-me-in-env` | Session signing secret; replace outside localhost |
| `LLM_API_KEY` | empty | Reserved for a future model-backed path |
| `LLM_MODEL` | `claude-sonnet-5` | Reserved model setting |
| `LLM_TEMPERATURE` | `0.0` | Reserved sampling setting |
| `KNOWLEDGE_SEED_PATH` | `data/knowledge_seed.json` | Approved knowledge seed path |

The current Worker does not call an LLM, so the `LLM_*` variables are not required for the MVP flows.

Frontend configuration:

| Variable | Default | Purpose |
|---|---|---|
| `BACKEND_URL` | `http://localhost:8000` | Backend target for the Next.js `/api/*` rewrite |
| `NEXT_PUBLIC_CUSTOMER_ID` | `demo-customer-1` | Demo customer header value |
| `NEXT_PUBLIC_AGENT_USER_ID` | `demo-agent-1` | Demo agent header value for the agent queue |

Never commit `.env` or real credentials. The production database password and session secret should be injected at runtime.

## Testing and evaluation

Run the backend suite:

```bash
cd backend
PYTHONPATH=src uv run pytest -q
uv run ruff check src tests
```

Run the MCP server tests from each server directory:

```bash
for s in knowledge-server support-data-server escalation-approval-server; do
  (cd "mcp-servers/$s" && uv run --project ../../backend python -m pytest tests -q)
done
```

Run the frontend checks:

```bash
cd frontend
npm run lint
npm run build
```

Run the Playwright smoke tests (requires the frontend and backend to be running):

```bash
cd frontend
npx playwright install chromium
npm run e2e
```

Run the golden-set evaluation (requires a running backend, applied migrations, and seeded knowledge):

```bash
uv run --project backend python eval/run_eval.py
```

For knowledge and chat cases without an HTTP server:

```bash
PYTHONPATH=backend/src:. uv run --project backend python eval/run_eval.py --no-api
```

The harness grades 14 golden cases across answer, refusal, retrieval, ticket creation, cross-customer isolation, escalation, and approval flows. It reports pass rate, escalation/containment rate, and a summary of success criteria SC-001 through SC-007, including p95 chat latency.

> The backend pytest fixture drops and recreates tables per session. After running tests, reseed knowledge before using the app or the evaluation harness.

## Limitations and current scope

This is a learning-focused MVP, not a production support platform.

- **Deterministic routing, not model reasoning.** Intent detection uses keyword and phrase rules. Paraphrases can fall through, and trigger coverage is intentionally small. The `anthropic` dependency and `LLM_*` settings are reserved for a future model-backed path.
- **MVP authentication.** `X-Customer-Id` and `X-User-Id` are development stand-ins for real session authentication. They must not be treated as production security.
- **In-process tool adapters.** The standalone MCP servers implement the tool contracts, but the running backend currently calls session-scoped adapters directly. The stdio/HTTP transport bridge is the remaining wiring.
- **Approval is a record, not an executor.** Approving an action changes its status and audit fields; no downstream fulfillment or account mutation is performed.
- **Tickets are create and read only.** There is no update, close, or delete path by design, for both the Worker and the API.
- **Small knowledge base and single scope.** The seeded FAQ is a starter set, with one chat channel, one language, and no streaming responses or knowledge-admin UI.
- **No production hardening.** Rate limiting, full session auth, dynamic security tests, and deployment observability are outside the current MVP.

## Future improvements

- Wire a real MCP transport (stdio or HTTP) between the Worker and the standalone servers.
- Replace header-based identity with real session authentication and role enforcement.
- Add a model-judged safety classifier behind the deterministic guardrails, with the same approval and escalation semantics.
- Build knowledge authoring, review, and approval workflows for support operations.
- Add an approval executor with idempotency, audit trails, and downstream action adapters.
- Expand ticket workflows while preserving the create/read-only Worker boundary.
- Add streaming replies, multilingual support, rate limiting, and richer observability.
- Make the golden set larger and run evaluation in CI on every change.
- Add production deployment hardening for Neon and Vercel, including secret rotation and health monitoring.

## Documentation

- [Architecture](docs/architecture.md)
- [API usage](docs/api.md)
- [Operations runbook](docs/runbook.md)
- [Security review](docs/security-review.md)
- [Quickstart](specs/001-ai-support-worker/quickstart.md)
- [Feature specification](specs/001-ai-support-worker/spec.md)
- [Implementation plan](specs/001-ai-support-worker/plan.md)
- [Data model](specs/001-ai-support-worker/data-model.md)
- [MCP tool contract](specs/001-ai-support-worker/contracts/mcp-tools.md)
- [Architecture decision records](history/adr/)

## How it was built

The repository is organized around the Spec-Driven Development workflow:

1. A ratified constitution defines safety, least privilege, evaluation, and human-in-the-loop principles.
2. The feature specification states the business outcome, user stories, functional requirements, and success criteria.
3. The implementation plan fixes the architecture, data model, API contract, and tool boundaries.
4. Tasks drive test-first implementation across the backend, Worker, MCP servers, and frontend.
5. A golden evaluation set and Playwright smoke tests verify behavior, containment, and safety properties.

See [`CLAUDE.md`](CLAUDE.md) and [`.specify/memory/constitution.md`](.specify/memory/constitution.md) for the governing workflow.

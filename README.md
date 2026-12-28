# AI Customer Support Worker — Human-in-the-Loop Demo

[![CI](https://github.com/Sohail-AI-Architect/ai-customer-support-worker/actions/workflows/ci.yml/badge.svg)](https://github.com/Sohail-AI-Architect/ai-customer-support-worker/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://ai-fde-lab.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=nextdotjs)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](./LICENSE)

A human-in-the-loop **AI Customer Support Worker** demo: bounded AI automation for support replies, with approvals, escalations, and an agent queue for safe handling.

**Live demo:** https://ai-fde-lab.vercel.app

## Try the demo

Compare a routine query with one that needs escalation. Follow how the workflow records the reason for the decision.

[Open the demo](https://ai-fde-lab.vercel.app) · [Inspect CI runs](https://github.com/Sohail-AI-Architect/ai-customer-support-worker/actions)

## What It Solves

**Problem:** Fully autonomous support bots can make unsafe decisions; fully manual support is slow.

**Solution:** This project demonstrates a bounded AI worker pattern — automate common support responses, escalate when needed, and keep humans in control for sensitive actions.

## Screenshots (Phase-2 UI)

| Chat (Light) | Chat (Dark) | Agent Queue |
|---|---|---|
| ![Chat light](docs/screenshots/chat-light.png) | ![Chat dark](docs/screenshots/chat.png) | ![Agent queue](docs/screenshots/agent.png) |

## Key Features

- **Customer chat UI** for support interactions.
- **Agent queue workflow** for escalations/approvals.
- **Bounded automation design** (human-in-the-loop controls).
- **Dark/Light theme toggle** (system preference + `localStorage`).
- **Polished UX:** responsive layout, smooth micro-interactions, `prefers-reduced-motion` support.
- **SEO/Sharing:** OpenGraph/Twitter metadata + OG image.

## Architecture

```mermaid
flowchart LR
  C[Customer] --> CHAT[Next.js Chat UI]
  CHAT --> API[FastAPI / Worker API]
  API --> LLM[AI Response / Rules]
  API --> DB[(Postgres)]
  API --> Q[Escalation / Approval Queue]
  A[Support Agent] --> AGENT[Next.js Agent Queue UI]
  AGENT --> API
  Q --> AGENT
```

## Tech Stack

- **Frontend:** Next.js 15, React 19, TypeScript
- **Backend:** FastAPI (Python)
- **Data:** PostgreSQL / migrations
- **Tooling:** Docker Compose, Playwright/evals (repo includes supporting assets)

<details>
<summary>Blank configuration checklist</summary>

Copy only the settings you need into local environment files. Keep credentials outside Git.

| Template | Variable | Local value |
| --- | --- | --- |
| [.env.example](.env.example) | `APP_NAME` | |
| [.env.example](.env.example) | `ENVIRONMENT` | |
| [.env.example](.env.example) | `DATABASE_URL` | |
| [.env.example](.env.example) | `SESSION_SECRET` | |
| [.env.example](.env.example) | `LLM_API_KEY` | |
| [.env.example](.env.example) | `LLM_MODEL` | |
| [.env.example](.env.example) | `LLM_TEMPERATURE` | |
| [.env.example](.env.example) | `KNOWLEDGE_SEED_PATH` | |

</details>

## Quick Start

### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Backend (local)
```bash
cd backend
# create venv + install requirements
uvicorn src.main:app --reload
```

See `.env.example` files for configuration placeholders.

## Verification

```bash
cd frontend
npm run lint
npm run typecheck
npm run build
```

Backend Python checks/tests run in CI (Python not installed on this machine).

## Security Notes

- No secrets committed; env examples provided.
- Demo session controls are local-demo only (no real production auth claims).
- Human-in-the-loop design for sensitive/escalated actions.

## License

MIT — see [LICENSE](./LICENSE).

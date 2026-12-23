# QA Bug Tracker

**Full-stack bug tracking and test management platform** built with Next.js, TypeScript, Prisma and Tailwind CSS. It gives a QA team one place to report bugs with a strict lifecycle, manage test cases, record executions linked to defects, and watch quality metrics on a dashboard — with role-based access for Admins, QA analysts and Developers.

![CI](https://github.com/ahmeddtemimi/qa-bug-tracker/actions/workflows/ci.yml/badge.svg)

## The problem

Small product teams often track defects in spreadsheets or chat threads. Bugs lose their reproduction steps, nobody knows which test cases actually passed on the latest build, and "fixed" bugs get closed without verification. This application models the professional QA workflow end to end:

- A bug cannot skip states: `NEW → TRIAGED → IN_PROGRESS → FIXED → VERIFIED → CLOSED`, with `REOPENED` when verification fails.
- Verification and closure are QA responsibilities — a developer cannot verify or close their own fix. The rule is enforced in the API, not just hidden in the UI.
- Test executions (`PASS` / `FAIL` / `BLOCKED`) can be linked to the bug they uncovered, so a failing test case always points at its defect.
- The dashboard computes the pass rate from the **latest execution of each active test case**, which is the number that matters before a release.

## Features

- **Authentication & roles** — email/password with bcrypt hashing, signed JWT session in an httpOnly cookie, `ADMIN` / `QA` / `DEVELOPER` roles enforced on every API route.
- **Bug tracking** — severity (Critical → Trivial), priority (P1–P4), steps to reproduce, expected vs actual behaviour, environment, reporter/assignee, comments and an auditable status history.
- **Lifecycle state machine** — single source of truth in [`src/lib/bug-lifecycle.ts`](src/lib/bug-lifecycle.ts), unit-tested, with role guards per transition.
- **Test management** — test cases with human-readable IDs (`TC-001`), preconditions, steps, expected results, priority and status.
- **Executions** — record results with notes and an optional linked bug; full history per test case.
- **QA dashboard** — open bugs, bugs by status/severity, active test cases, pass rate, recent activity.
- **Search & filters** — by text, status, severity, priority, project and assignee.
- **Validated REST API** — zod schemas on every payload, consistent error shape, correct HTTP status codes (400/401/403/404/409/422).
- **Realistic seed data** — a fictional e-commerce store and mobile banking app with 10 bugs, 14 test cases and 13 executions.

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router, React Server Components) |
| Language | TypeScript (strict) |
| UI | Tailwind CSS 4, responsive layout |
| Database | Prisma ORM — SQLite by default, PostgreSQL supported |
| Auth | bcrypt password hashing, JWT (`jose`) in httpOnly cookie |
| Validation | zod |
| Tests | Vitest (unit + API integration) |
| CI | GitHub Actions (lint, typecheck, test, build) |

## Architecture

```mermaid
flowchart LR
    subgraph Client["Browser"]
        UI["React UI<br/>(Server + Client Components)"]
    end
    subgraph Server["Next.js server"]
        MW["Middleware<br/>(page guard)"]
        API["REST route handlers<br/>/api/*"]
        AUTH["Auth & roles<br/>bcrypt + JWT cookie"]
        LIFE["Bug lifecycle<br/>state machine"]
        VAL["zod validation"]
        ORM["Prisma Client"]
    end
    DB[("SQLite (default)<br/>or PostgreSQL")]

    UI --> MW
    UI -->|fetch JSON| API
    API --> AUTH
    API --> VAL
    API --> LIFE
    API --> ORM
    ORM --> DB
```

Domain model: `User`, `Project`, `Bug`, `Comment`, `TestCase`, `TestExecution` — see [`prisma/schema.prisma`](prisma/schema.prisma).

## Getting started

Requirements: Node.js 20+ and npm.

```bash
git clone https://github.com/ahmeddtemimi/qa-bug-tracker.git
cd qa-bug-tracker
npm install
cp .env.example .env        # adjust SESSION_SECRET
npm run db:push             # create the SQLite database
npm run db:seed             # load demo users, bugs and test cases
npm run dev                 # http://localhost:3000
```

### Demo accounts

Seeded for local evaluation only — never use them in a real deployment.

| Role | Email | Password |
| --- | --- | --- |
| ADMIN | `admin@demo.local` | `Admin123!` |
| QA | `qa@demo.local` | `Qa123456!` |
| DEVELOPER | `dev@demo.local` | `Dev123456!` |

Try the role rules: sign in as the developer and notice you cannot triage a bug or verify a fix; sign in as QA and you cannot mark a bug `FIXED`.

### PostgreSQL

The demo runs on SQLite with zero configuration, and that is the setup verified by the test suite and CI. The schema only uses portable types, so switching to PostgreSQL takes three steps:

```bash
docker compose up -d        # starts PostgreSQL 16 (see docker-compose.yml)
```

1. In `prisma/schema.prisma`, change the datasource provider to `postgresql`.
2. In `.env`, set `DATABASE_URL="postgresql://qa_tracker:qa_tracker@localhost:5432/qa_tracker?schema=public"`.
3. Run `npx prisma generate && npm run db:push && npm run db:seed`.

## API overview

All endpoints require a session cookie except `POST /api/auth/login`. Errors use one shape: `{ "error": { "code", "message", "details"? } }`.

| Method | Endpoint | Description | Roles |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | Sign in, sets session cookie | public |
| POST | `/api/auth/logout` | Sign out | any |
| GET | `/api/auth/me` | Current user | any |
| GET | `/api/users` | Team directory (assignee picker) | any |
| GET / POST | `/api/projects` | List / create projects | any / ADMIN, QA |
| GET | `/api/projects/:id` | Project detail | any |
| GET / POST | `/api/bugs` | List (search + filters) / report a bug | any |
| GET / PATCH | `/api/bugs/:id` | Bug detail / update fields | any |
| POST | `/api/bugs/:id/transition` | Lifecycle transition (+ optional comment) | per state machine |
| POST | `/api/bugs/:id/comments` | Add a comment | any |
| GET / POST | `/api/test-cases` | List / create test cases | any / ADMIN, QA |
| GET / PATCH | `/api/test-cases/:id` | Detail / update | any / ADMIN, QA |
| POST | `/api/test-cases/:id/executions` | Record PASS/FAIL/BLOCKED | ADMIN, QA |
| GET | `/api/dashboard` | QA metrics aggregates | any |

## Testing

```bash
npm test          # Vitest: unit + API integration
npm run typecheck # tsc --noEmit
npm run lint      # ESLint
npm run build     # production build
```

- **Unit tests** cover the bug lifecycle state machine, role rules and every zod validation schema.
- **Integration tests** call the real route handlers against a throwaway SQLite database: login success/failure, 401/403/409/422 paths, the full `NEW → … → VERIFIED` flow with role enforcement, comments, test-case creation, executions linked to bugs, and dashboard aggregates.

## Continuous integration

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push and pull request: install, Prisma client generation, lint, typecheck, tests and production build.

## Project structure

```
prisma/            schema + seed data
src/app/           pages (dashboard, bugs, test cases, projects, login)
src/app/api/       REST route handlers
src/components/    UI components (badges, filters, forms, sidebar)
src/lib/           auth, validation, lifecycle, errors, db client
tests/             unit + integration tests
```

## Skills demonstrated

Full-stack TypeScript development · REST API design with validation and consistent errors · relational data modelling with Prisma · authentication and role-based authorization · state-machine design for a defect lifecycle · QA domain modelling (severity vs priority, test cases, executions, pass rate) · unit and integration testing · CI with GitHub Actions · responsive UI with Tailwind CSS.

## Roadmap

- Screenshots / demo GIF in this README
- File attachments (screenshots/evidence) on bugs and executions
- Test plans and release-based execution cycles
- Email notifications on assignment and status change
- Audit log table for field-level changes
- Playwright end-to-end test suite

## License

[MIT](LICENSE) © Ahmed Temimi

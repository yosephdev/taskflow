# TaskFlow

A minimal, production-shaped **multi-tenant project & task management SaaS**.
Built to demonstrate the architecture you'd actually use to scale a startup to
millions of users — without the bloat.

Stack: **Next.js 15 (App Router) · TypeScript · Prisma · PostgreSQL · Tailwind**

---

## 1. System architecture

```
                    ┌──────────────────────────────────────────┐
   Browser ───────▶ │  Next.js (App Router)                     │
   (React 19)       │                                           │
                    │  ┌─────────────┐      ┌─────────────────┐ │
                    │  │ Server      │      │ Route Handlers  │ │
                    │  │ Components  │      │  (/api/* REST)  │ │
                    │  │ (RSC pages) │      │  external/mobile│ │
                    │  └──────┬──────┘      └────────┬────────┘ │
                    │         │                      │          │
                    │         ▼                      ▼          │
                    │     ┌────────────────────────────────┐   │
                    │     │   Service layer (src/server)    │   │  ← single source of
                    │     │   authz + business logic        │   │    truth for logic
                    │     └───────────────┬────────────────┘   │
                    │                     │                     │
   Edge ─────────── │  middleware.ts (cookie gate)             │
                    └─────────────────────┼───────────────────-┘
                                          ▼
                                  ┌───────────────┐
                                  │  PostgreSQL   │
                                  │  (Prisma ORM) │
                                  └───────────────┘
```

**Key design decision — one service layer, two transports.** Business logic and
authorization live in `src/server/services/*`. Both server components (internal,
no HTTP hop) and the REST route handlers (external clients, mobile, integrations)
call the *same* functions. Logic is never duplicated or able to drift.

### Why this scales
- **Stateless app tier** → run N instances behind a load balancer; sessions live
  in Postgres, not memory. Deploy to Vercel/Railway/Fly and scale horizontally.
- **Tenant isolation by construction** → every tenant row hangs off an
  `Organization`; `requireMembership()` is the single chokepoint every read/write
  passes through. No query can cross an org boundary.
- **Indexed access paths** → indexes mirror real query patterns (board fetch,
  membership lookup), so reads stay fast as rows grow.
- **Connection pooling** → single Prisma client per instance; add PgBouncer /
  Prisma Accelerate when you outgrow direct connections.

### Next steps as you grow
Redis for rate-limiting & caching · background jobs (BullMQ/Inngest) for email &
webhooks · read replicas · row-level audit log · WebSockets for live board
updates · OpenTelemetry tracing.

---

## 2. File structure

```
taskflow/
├── prisma/
│   ├── schema.prisma          # data model (source of truth)
│   └── seed.ts                # demo workspace + tasks
├── src/
│   ├── middleware.ts          # edge auth gate (cookie presence)
│   ├── lib/                   # framework-agnostic helpers
│   │   ├── env.ts             # zod-validated environment
│   │   ├── db.ts              # Prisma singleton
│   │   ├── password.ts        # bcrypt hashing
│   │   ├── errors.ts          # typed domain errors → HTTP status
│   │   └── validations.ts     # zod request schemas
│   ├── server/                # server-only logic
│   │   ├── auth.ts            # session create/destroy/resolve
│   │   ├── authz.ts           # requireUser / requireMembership
│   │   ├── http.ts            # error → JSON envelope mapping
│   │   └── services/          # ← business logic (reused everywhere)
│   │       ├── accounts.ts    #   signup / login
│   │       ├── orgs.ts        #   workspace listing
│   │       ├── projects.ts    #   project CRUD + authz
│   │       └── tasks.ts       #   task CRUD + authz
│   └── app/
│       ├── layout.tsx, page.tsx, globals.css
│       ├── (auth)/            # login / signup (route group)
│       ├── (app)/             # authenticated shell
│       │   ├── dashboard/     #   workspace + projects
│       │   └── projects/[projectId]/  # kanban board
│       └── api/               # REST endpoints (route handlers)
│           ├── auth/{signup,login,logout}
│           ├── orgs/[orgId]/projects
│           ├── projects/[projectId]/tasks
│           ├── tasks/[taskId]
│           └── health
```

---

## 3. Database schema

| Model | Purpose | Key constraints / indexes |
|-------|---------|---------------------------|
| `User` | account + credentials | `email` unique |
| `Session` | server-side session | stores **SHA-256 hash** of token only; `expiresAt` indexed |
| `Organization` | tenant / workspace | `slug` unique |
| `Membership` | user ↔ org with `Role` | unique `(userId, orgId)`; indexed by `orgId` |
| `Project` | board within an org | unique `(orgId, key)` |
| `Task` | card on a board | index `(projectId, status, position)` for board reads |

Enums: `Role(OWNER/ADMIN/MEMBER)`, `TaskStatus(TODO/IN_PROGRESS/DONE)`,
`Priority(LOW/MEDIUM/HIGH/URGENT)`. Tasks use a fractional `position` for cheap
reordering. Full definition in [`prisma/schema.prisma`](prisma/schema.prisma).

---

## 4. API endpoints

All responses use a `{ data }` / `{ error: { code, message } }` envelope.
Auth is via the `tf_session` httpOnly cookie.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/api/auth/signup` | – | Create user + first workspace, start session |
| `POST` | `/api/auth/login` | – | Authenticate, start session |
| `POST` | `/api/auth/logout` | session | End session |
| `GET`  | `/api/orgs/:orgId/projects` | member | List projects |
| `POST` | `/api/orgs/:orgId/projects` | admin+ | Create project |
| `GET`  | `/api/projects/:projectId/tasks` | member | List tasks |
| `POST` | `/api/projects/:projectId/tasks` | member | Create task |
| `PATCH`| `/api/tasks/:taskId` | member | Update task (status/priority/…) |
| `DELETE`| `/api/tasks/:taskId` | admin+ | Delete task |
| `GET`  | `/api/health` | – | Liveness + DB readiness probe |

---

## 5. UI architecture

- **Server Components** render pages and fetch via the service layer directly —
  no client-side data fetching on load, no waterfalls.
- **Client Components** are small islands for interactivity: `AuthForm`,
  `Board` (optimistic updates with rollback), `NewProject`, `LogoutButton`.
- **Route groups** separate the marketing/`(auth)` shell from the `(app)` shell.
- Styling is **Tailwind**; swap in shadcn/ui as the component library grows.

---

## 6. Running locally

```bash
# 1. Install
npm install

# 2. Postgres (Docker example)
docker run --name taskflow-pg -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=taskflow -p 5432:5432 -d postgres:16

# 3. Env
cp .env.example .env
#   set SESSION_SECRET:  openssl rand -base64 48

# 4. Migrate + seed
npm run db:migrate
npm run db:seed

# 5. Dev
npm run dev        # http://localhost:3000
```

Demo login: **demo@taskflow.dev** / **password123**

## 7. Production deployment

1. Provision managed Postgres (Neon/Supabase/RDS) → set `DATABASE_URL`.
2. Set a strong `SESSION_SECRET` and `NODE_ENV=production` (enables `secure` cookies).
3. Build runs `prisma generate && next build`; release step runs `npm run db:deploy`.
4. Point a load balancer / uptime monitor at `/api/health`.
5. Deploy to Vercel, Railway, or any Node host — the app tier is stateless.

## Security notes
- Passwords hashed with bcrypt (cost 12); login is timing-safe.
- Session tokens are random 256-bit; only their SHA-256 hash is stored.
- Cookies are `httpOnly`, `sameSite=lax`, `secure` in production.
- All input validated with Zod; tenant access enforced on every service call.
- Security headers set in `next.config.ts`.
```

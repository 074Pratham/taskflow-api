# TaskFlow API

A production-ready REST API with JWT Authentication, Role-Based Access Control, and a React frontend — built for the Primetrade.ai Backend Developer Intern assignment.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js 20 + Express 4 |
| Database | MongoDB (Mongoose ODM) |
| Auth | JWT (access + refresh tokens) |
| Validation | express-validator |
| Documentation | Swagger / OpenAPI 3.0 |
| Frontend | React 18 + Vite |
| Deployment | Docker + Docker Compose |
| Logging | Winston |
| Security | Helmet, CORS, Rate Limiting, bcrypt |

---

## Quick Start

### Option A — Docker (recommended)

```bash
git clone https://github.com/your-username/taskflow-api
cd taskflow-api
cp .env.example .env   # edit secrets
docker compose up -d
node scripts/seed.js   # optional: seed demo data
```

Services start at:
- **API:** http://localhost:5000
- **Frontend:** http://localhost:3000
- **Swagger Docs:** http://localhost:5000/api-docs

### Option B — Local Development

**Prerequisites:** Node.js 18+, MongoDB running locally

```bash
# Backend
git clone https://github.com/your-username/taskflow-api
cd taskflow-api
npm install
cp .env.example .env
# Edit MONGO_URI and JWT secrets in .env
node scripts/seed.js   # seed demo users
npm run dev            # runs on :5000

# Frontend (separate terminal)
cd frontend
npm install
npm run dev            # runs on :3000
```

---

## Environment Variables

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/taskflow
JWT_SECRET=your_secret_min_32_chars
JWT_EXPIRE=7d
JWT_REFRESH_SECRET=your_refresh_secret
JWT_REFRESH_EXPIRE=30d
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
```

---

## API Reference

### Base URL
```
http://localhost:5000/api/v1
```

### Authentication
All protected routes require:
```
Authorization: Bearer <jwt_token>
```

---

### Auth Endpoints

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/auth/register` | Public | Register new user |
| POST | `/auth/login` | Public | Login, returns JWT |
| POST | `/auth/refresh` | Public | Refresh access token |
| POST | `/auth/logout` | Protected | Invalidate refresh token |
| GET | `/auth/me` | Protected | Get current user profile |
| PUT | `/auth/change-password` | Protected | Change password |

### Task Endpoints

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/tasks` | Protected | List tasks (own; admin sees all) |
| POST | `/tasks` | Protected | Create task |
| GET | `/tasks/:id` | Protected | Get task by ID |
| PUT | `/tasks/:id` | Owner/Admin | Update task |
| DELETE | `/tasks/:id` | Owner/Admin | Delete task |
| PATCH | `/tasks/:id/archive` | Owner/Admin | Toggle archive |
| GET | `/tasks/stats` | Admin | Task statistics |

#### Query Parameters for GET /tasks
| Param | Type | Description |
|-------|------|-------------|
| `page` | number | Page number (default: 1) |
| `limit` | number | Items per page (default: 10, max: 100) |
| `status` | string | Filter: `todo`, `in_progress`, `done` |
| `priority` | string | Filter: `low`, `medium`, `high` |
| `sortBy` | string | Sort field: `createdAt`, `dueDate`, `priority`, `title` |
| `order` | string | `asc` or `desc` |
| `search` | string | Full-text search |

### Admin Endpoints

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/admin/dashboard` | Admin | Platform statistics |
| GET | `/admin/users` | Admin | All users (paginated) |
| PATCH | `/admin/users/:id/role` | Admin | Change user role |
| PATCH | `/admin/users/:id/status` | Admin | Toggle user active status |

---

## Database Schema

### User
```js
{
  name: String,           // required, 2–50 chars
  email: String,          // required, unique, lowercase
  password: String,       // hashed with bcrypt (cost 12), never returned
  role: "user" | "admin", // default: "user"
  isActive: Boolean,      // default: true
  refreshToken: String,   // hashed, select: false
  lastLogin: Date,
  passwordChangedAt: Date,
  createdAt, updatedAt    // auto timestamps
}
```

### Task
```js
{
  title: String,                        // required, 3–100 chars
  description: String,                  // optional, max 1000 chars
  status: "todo"|"in_progress"|"done",  // default: "todo"
  priority: "low"|"medium"|"high",      // default: "medium"
  dueDate: Date,                        // must be future date
  tags: [String],                       // array of strings
  owner: ObjectId → User,               // required ref
  isArchived: Boolean,                  // default: false
  createdAt, updatedAt
}
```

#### Indexes
- `User.email` — unique lookup
- `Task.{owner, status}` — filtered task queries
- `Task.{owner, priority}` — priority-filtered queries
- `Task.{title, description}` — full-text search

---

## Security Practices

1. **Password hashing** — bcrypt with cost factor 12
2. **JWT** — short-lived access tokens (7d) + long-lived refresh tokens (30d); refresh tokens stored server-side and invalidated on logout
3. **Input validation & sanitization** — express-validator on all inputs; `.escape()` on string fields
4. **Rate limiting** — global 100 req/15min; stricter 10 req/15min on auth endpoints
5. **HTTP security headers** — Helmet sets CSP, HSTS, X-Frame-Options, etc.
6. **CORS** — explicit allowlist of origins
7. **Request size limiting** — body parser capped at 10kb
8. **Role-based access** — middleware checks role before reaching controller
9. **Non-root Docker** — runs as `nodejs` user in container

---

## API Documentation

- **Swagger UI:** http://localhost:5000/api-docs
- **OpenAPI JSON:** http://localhost:5000/api-docs.json
- **Postman Collection:** `docs/TaskFlow.postman_collection.json`

To use Postman collection:
1. Import `docs/TaskFlow.postman_collection.json`
2. Run "Login" request — token is auto-saved to collection variable
3. All subsequent requests automatically use the saved token

---

## Scalability Notes

### Current Architecture
Single monolithic Node.js service with MongoDB. Suitable for early-stage with proper configuration.

### Scaling Path

**Horizontal Scaling**
- API is stateless (JWT-based) — multiple instances can run behind a load balancer (Nginx/AWS ALB) without session sharing
- MongoDB replica sets for read scaling; sharding for write scaling at large volume

**Caching (Redis)**
- Redis integration ready (`REDIS_URL` env var configured)
- Cache hot paths: `GET /tasks` with filters, user profile lookups
- Cache invalidation on writes with cache tags

**Microservices Migration**
When traffic justifies it, split into:
- `auth-service` — register/login/refresh
- `task-service` — CRUD + business logic
- `notification-service` — email/push alerts on task events
- API Gateway (Kong/AWS API GW) handles routing + rate limiting

**Message Queue (future)**
- Bull/BullMQ + Redis for async jobs (email notifications, bulk operations)
- Prevents blocking request handlers for slow operations

**Observability**
- Winston structured logging → ship to Datadog/CloudWatch
- Prometheus metrics endpoint for Grafana dashboards
- Distributed tracing with OpenTelemetry

**Deployment**
```
GitHub → CI/CD (GitHub Actions) → Docker build → ECR → ECS Fargate
                                              ↓
                                        MongoDB Atlas
                                        Redis (ElastiCache)
```

---

## Project Structure

```
taskflow-api/
├── src/
│   ├── config/          # DB connection, Swagger spec
│   ├── controllers/     # Route handlers (auth, tasks, admin)
│   ├── middleware/       # Auth, error handling, validation
│   ├── models/          # Mongoose schemas (User, Task)
│   ├── routes/          # Express routers with Swagger JSDoc
│   ├── utils/           # Logger, response helpers
│   ├── validators/      # express-validator rule sets
│   └── server.js        # App entry point
├── frontend/            # React + Vite SPA
│   └── src/
│       ├── pages/       # Login, Register, Dashboard, AdminPanel
│       ├── components/  # TaskModal
│       └── utils/       # API client, AuthContext
├── scripts/
│   └── seed.js          # Demo data seeder
├── docs/
│   └── TaskFlow.postman_collection.json
├── Dockerfile
├── docker-compose.yml
└── .env.example
```

---

## Demo Accounts (after seeding)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@taskflow.dev | Admin123 |
| User | user@taskflow.dev | User1234 |

---

## License

MIT — built for Primetrade.ai Backend Intern Assignment

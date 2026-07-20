# TaskFlow — Full-Stack Setup Guide
# 6 Microservices + React Frontend

---

## System Architecture

```
Browser (React — port 3000)
        │
        ▼  HTTP  (Authorization: Bearer <jwt>)
API Gateway  ─── port 8080  (routes + JWT validation)
        │
        ├── /auth/**          ─▶  auth-service         (8081)  DB: taskflow_auth
        ├── /users/**         ─▶  user-service          (8082)  DB: taskflow_user
        ├── /tasks/**         ─▶  task-service          (8083)  DB: taskflow_task
        └── /notifications/** ─▶  notification-service  (8084)  DB: taskflow_notification

All 4 business services register with:
        Eureka Server  ─── port 8761  (service discovery)
```

---

## Step 1 — MySQL Setup

Run these SQL commands in your MySQL client:

```sql
CREATE DATABASE IF NOT EXISTS taskflow_auth;
CREATE DATABASE IF NOT EXISTS taskflow_user;
CREATE DATABASE IF NOT EXISTS taskflow_task;
CREATE DATABASE IF NOT EXISTS taskflow_notification;
```

Or run the provided `mysql-setup.sql` file:
```bash
mysql -u root -p < mysql-setup.sql
```

> Default credentials used by all services: `root / root`
> Change in each service's `application.yml` if your MySQL uses different credentials.

---

## Step 2 — Start Backend (in this exact order)

Open a separate terminal for each service.

### Terminal 1 — Eureka Server (port 8761)
```bash
cd eureka-server
mvn spring-boot:run
```
Wait for: `Started EurekaServerApplication`
Dashboard: http://localhost:8761

---

### Terminal 2 — API Gateway (port 8080)
```bash
cd api-gateway
mvn spring-boot:run
```
Wait for: `Started ApiGatewayApplication`
Verify: http://localhost:8761 shows `API-GATEWAY` registered

---

### Terminal 3 — Auth Service (port 8081)
```bash
cd auth-service
mvn spring-boot:run
```
Wait for: `Started AuthServiceApplication`

**On first start**, auth-service automatically creates a default ADMIN account:
- Email:    `admin@taskflow.com`
- Password: `Admin123`

---

### Terminal 4 — User Service (port 8082)
```bash
cd user-service
mvn spring-boot:run
```

---

### Terminal 5 — Task Service (port 8083)
```bash
cd task-service
mvn spring-boot:run
```

---

### Terminal 6 — Notification Service (port 8084)
```bash
cd notification-service
mvn spring-boot:run
```

---

Verify all 4 business services appear in Eureka at http://localhost:8761

---

## Step 3 — Start React Frontend

```bash
cd taskflow-frontend
npm install
npm start
```

Opens at: http://localhost:3000

---

## Step 4 — Login

Use the auto-seeded admin account:
- Email:    `admin@taskflow.com`
- Password: `Admin123`

---

## Frontend Pages

| Page            | Route           | Access               | What it does                                      |
|-----------------|-----------------|----------------------|---------------------------------------------------|
| Login           | `/login`        | Public               | POST /auth/login → stores JWT                     |
| Register        | `/register`     | Public               | POST /auth/register                               |
| Dashboard       | `/dashboard`    | All authenticated    | Live stats from all 4 services + JWT info         |
| Tasks           | `/tasks`        | All authenticated    | View/create/assign/update tasks                   |
| Users           | `/users`        | All authenticated    | View user profiles (ADMIN: create + all-users)    |
| Notifications   | `/notifications`| All authenticated    | Read-only list of auto-generated notifications    |

---

## Role Permissions

| Action                 | ADMIN | MANAGER | USER |
|------------------------|-------|---------|------|
| View tasks (GET /tasks)| ✅   | ✅      | ✅   |
| Create task (POST)     | ✅   | ✅      | ❌   |
| Assign task (POST /assign) | ✅ | ❌   | ❌   |
| Update task (PUT)      | ✅   | ✅      | ✅   |
| View users (GET /users)| ✅   | ✅      | ✅   |
| Create user profile    | ✅   | ❌      | ❌   |
| View all-users         | ✅   | ❌      | ❌   |
| View notifications     | ✅   | ✅      | ✅   |

---

## Password Rules (enforced on Register page)

The backend validates passwords with this regex:
```
^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$
```
Requirements:
- At least 6 characters
- At least one uppercase letter (A-Z)
- At least one lowercase letter (a-z)
- At least one digit (0-9)

Examples:
- ✅ `Admin123`
- ✅ `Taskflow1`
- ❌ `password` (no uppercase, no digit)
- ❌ `PASSWORD1` (no lowercase)

---

## API Reference

### Auth Service (/auth/**)
```bash
# Register
curl -X POST http://localhost:8080/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"john","email":"john@example.com","password":"John123"}'
# Response: {"message":"User registered successfully"}

# Login
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"John123"}'
# Response: {"token":"eyJ...","username":"john","role":"USER"}
```

### Task Service (/tasks/**)
```bash
TOKEN="eyJ..."  # from login

# Get all tasks
curl -H "Authorization: Bearer $TOKEN" http://localhost:8080/tasks

# Create task (ADMIN or MANAGER)
curl -X POST http://localhost:8080/tasks \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Fix bug","description":"Critical fix","assignee":"john","status":"PENDING"}'

# Assign task (ADMIN only — sets status=ASSIGNED automatically)
curl -X POST http://localhost:8080/tasks/assign \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Deploy feature","description":"Deploy to prod","assignee":"john"}'

# Update task (mark as COMPLETED — triggers notification automatically)
curl -X PUT http://localhost:8080/tasks/1 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Fix bug","description":"Done","status":"COMPLETED","assignee":"john"}'
```

### User Service (/users/**)
```bash
# Get all user profiles
curl -H "Authorization: Bearer $TOKEN" http://localhost:8080/users

# Get all users (ADMIN only)
curl -H "Authorization: Bearer $TOKEN" http://localhost:8080/users/all-users
```

### Notification Service (/notifications/**)
```bash
# Get all notifications
curl -H "Authorization: Bearer $TOKEN" http://localhost:8080/notifications
```

---

## How Notifications Work

Notifications are **auto-generated** by task-service via Feign client calls to notification-service.

| Trigger                        | Notification Message               |
|--------------------------------|------------------------------------|
| Task created/assigned          | `<title> is assigned to <assignee>` |
| Task status changed to COMPLETED | `<title> is completed`            |

No manual creation is needed — just create/complete tasks and they appear in the Notifications page.

---

## Frontend Project Structure

```
taskflow-frontend/
├── public/
│   └── index.html               ← Google Fonts + Bootstrap Icons CDN
├── src/
│   ├── components/
│   │   ├── Navbar.jsx           ← Sticky nav with links + role badge + logout
│   │   └── PrivateRoute.jsx     ← Redirects unauthenticated users to /login
│   ├── pages/
│   │   ├── LoginPage.jsx        ← POST /auth/login
│   │   ├── RegisterPage.jsx     ← POST /auth/register (with password strength meter)
│   │   ├── DashboardPage.jsx    ← Live stats from all 4 services
│   │   ├── TasksPage.jsx        ← Full task management with role-gated modals
│   │   ├── UsersPage.jsx        ← User profiles with ADMIN create
│   │   ├── NotificationsPage.jsx← Auto-generated notification feed
│   │   └── NotFoundPage.jsx     ← 404 fallback
│   ├── services/
│   │   ├── api.js               ← Axios instance + JWT interceptor + 401 handler
│   │   ├── authService.js       ← login(), register(), logout(), getUser()
│   │   ├── taskService.js       ← getAllTasks(), createTask(), assignTask(), updateTask()
│   │   ├── userService.js       ← getAllUsers(), getAdminUsers(), createUser()
│   │   └── notificationService.js ← getAllNotifications()
│   ├── utils/
│   │   └── jwtUtils.js          ← decodeJwtPayload(), formatExpiry(), truncateJwt()
│   ├── App.js                   ← BrowserRouter + all Routes
│   ├── index.js                 ← ReactDOM entry point
│   └── index.css                ← Complete design system (dark industrial theme)
├── .env                         ← REACT_APP_API_BASE_URL=http://localhost:8080
└── package.json
```

---

## Common Errors & Fixes

| Error | Cause | Fix |
|-------|-------|-----|
| Network Error on login | API Gateway not running | Start services in correct order |
| 401 on login | Wrong credentials | Use `admin@taskflow.com` / `Admin123` |
| 403 on task assign | Not ADMIN role | Login as admin to use assign |
| 404 for `/tasks` | task-service not in Eureka | Wait 30s, check http://localhost:8761 |
| Password rejected | Doesn't match regex | Needs uppercase + lowercase + digit |
| "Username already exists" | Duplicate username | Choose a different username |
| Tasks created but no notifications | notification-service down | Start notification-service |
| CORS error in browser | Gateway CORS missing | Add `globalcors` to api-gateway application.yml |

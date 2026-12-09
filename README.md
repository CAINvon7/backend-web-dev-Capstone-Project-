# CollabFlow — Project Management & Team Collaboration Platform

**Selected Capstone Domain:** Project 5 — Project Management and Team Collaboration Platform

CollabFlow is a full-stack web application where teams create workspaces, manage projects, assign tasks on Kanban boards and list views, collaborate via comments and attachment links, track milestones, and monitor progress with role-based access control.

---

## Features

- **Authentication & Workspaces:** Secure registration/login with `bcryptjs` and JWT, workspace creation, and invite-code joining (`DEMO2026`).
- **Role-Based Access Control (RBAC):** Three workspace roles (`admin`, `manager`, `member`) enforced on backend routes via middleware.
- **Project Management:** Create, edit, filter, and delete projects with member assignment and automatic task-completion progress bars.
- **Kanban & List Task Views:** Tasks with priority (`low`, `medium`, `high`, `urgent`), status (`todo`, `in_progress`, `review`, `done`), due dates, assignees, attachment links, and filters.
- **Collaboration & Audit Trail:** Task comments, workspace activity feed, and real-time notification alerts for assignments, comments, and status changes.
- **Milestones & Calendar:** Schedule project milestones and track upcoming deadlines.
- **Team & Admin Panel:** Manage workspace invite codes, update member roles, and remove members (with confirmation dialogs).

---

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS v4, React Router v7, Axios, Lucide Icons
- **Backend:** Node.js, Express.js, Morgan, CORS
- **Database:** MongoDB with Mongoose
- **Security:** `bcryptjs` password hashing, JWT (`jsonwebtoken`), `dotenv` environment configuration

---

## Installation & Local Run Steps

### 1. Prerequisites
- Node.js (v18+ recommended)
- MongoDB running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas URI)

### 2. Environment Configuration
Copy `.env.example` to `server/.env` and configure your values:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/capstone_pm_platform
JWT_SECRET=replace_with_a_strong_random_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### 3. Install Dependencies & Seed Demo Data
```bash
# Install backend dependencies and seed MongoDB
cd server
npm install
npm run seed

# Install frontend dependencies
cd ../client
npm install
```

### 4. Run the Application
Open two terminals:
```bash
# Terminal 1: Start Backend (http://localhost:5000)
cd server
npm run dev

# Terminal 2: Start Frontend (http://localhost:5173)
cd client
npm run dev
```

---

## Demo Accounts (Local Use)

All seeded demo accounts use the password **`Demo@1234`** and belong to the **`CollabFlow Product Team`** workspace (Invite Code: **`DEMO2026`**):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin (Owner)** | `admin@collabflow.demo` | `Demo@1234` |
| **Project Manager** | `manager@collabflow.demo` | `Demo@1234` |
| **Team Member** | `member@collabflow.demo` | `Demo@1234` |

---

## Database Schema & Relationships

```mermaid
erDiagram
    User ||--o{ WorkspaceMember : belongs_to
    Workspace ||--o{ WorkspaceMember : has
    Workspace ||--o{ Project : contains
    Project ||--o{ Task : contains
    Project ||--o{ Milestone : tracks
    Task ||--o{ Comment : has
    User ||--o{ Notification : receives
    Workspace ||--o{ Activity : logs
```

- **User:** `name`, `email`, `passwordHash`, `role`, `title`, `bio`, `avatarColor`
- **Workspace:** `name`, `description`, `ownerId`, `inviteCode`
- **WorkspaceMember:** `workspaceId`, `userId`, `role` (`admin` | `manager` | `member`)
- **Project:** `workspaceId`, `name`, `description`, `ownerId`, `members[]`, `startDate`, `endDate`, `status`, `color`
- **Task:** `workspaceId`, `projectId`, `title`, `description`, `assigneeIds[]`, `reporterId`, `priority`, `status`, `dueDate`, `attachments[]`
- **Comment:** `taskId`, `userId`, `body`
- **Milestone:** `workspaceId`, `projectId`, `title`, `description`, `dueDate`, `status`
- **Activity & Notification:** Audit logs and user alerts

---

## API Endpoint List

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user |
| `POST` | `/api/auth/login` | Public | Authenticate and return JWT |
| `GET` | `/api/auth/me` | Protected | Get current user profile |
| `GET` | `/api/workspaces` | Protected | List user's workspaces |
| `POST` | `/api/workspaces` | Protected | Create a workspace |
| `POST` | `/api/workspaces/join` | Protected | Join workspace via invite code |
| `GET` | `/api/workspaces/:workspaceId/dashboard` | Member | Dashboard KPIs, my tasks, milestones |
| `GET/POST` | `/api/workspaces/:workspaceId/projects` | Member / Admin,Manager | List or create projects |
| `PUT/DELETE` | `/api/workspaces/:workspaceId/projects/:projectId` | Admin,Manager / Admin | Update or delete project |
| `GET/POST` | `/api/workspaces/:workspaceId/tasks` | Member | List (filtered) or create tasks |
| `PUT/DELETE` | `/api/workspaces/:workspaceId/tasks/:taskId` | Member / Privileged | Update or delete task |
| `POST` | `/api/workspaces/:workspaceId/tasks/:taskId/comments` | Member | Add comment to task |
| `GET/POST` | `/api/workspaces/:workspaceId/milestones` | Member / Admin,Manager | List or create milestones |
| `GET` | `/api/notifications` | Protected | Fetch user notifications |

Import `postman_collection.json` into Postman to test all endpoints.

---

## Viva Preparation Guide

### Project Structure
- `server/` follows an MVC-style layered architecture: `models/` (Mongoose schemas), `controllers/` (business logic), `routes/` (Express routers), `middleware/` (`protect`, `requireWorkspaceMember`, `requireWorkspaceRole`, centralized `errorHandler`), and `utils/` (`ApiError`, `asyncHandler`, `seed.js`).
- `client/` uses React Context (`AuthContext`, `WorkspaceContext`, `ToastContext`), a centralized Axios instance (`services/api.js`) with JWT injection, reusable components (`AppLayout`, `ConfirmDialog`, `Avatar`), and domain pages.

### Three Important API Routes to Explain
1. **`POST /api/workspaces/:workspaceId/projects`**: Protected by `protect`, `requireWorkspaceMember`, and `requireWorkspaceRole('admin', 'manager')`. Validates input, creates the project, logs an `Activity` entry, and dispatches `Notification` records to assigned members.
2. **`PUT /api/workspaces/:workspaceId/tasks/:taskId`**: Updates task fields or Kanban status. Compares `previousStatus` and `previousAssignees` to log status transitions and notify newly assigned users.
3. **`POST /api/workspaces/join`**: Looks up a workspace by `inviteCode`, prevents duplicate memberships (`409 Conflict`), and adds the user with the default `member` role.

---

## Local Demonstration Walkthrough

1. Open `http://localhost:5173` and click **Try Demo Accounts** -> **Admin** -> **Sign in**.
2. Review the **Dashboard** KPIs, **Projects** progress bars, and open **Customer Portal v2.0** to view the **Kanban Board**.
3. Move a task from `To Do` to `In Progress`, open it to post a **Comment**, and refresh the page to confirm MongoDB persistence.
4. Log out and sign in as **Member** (`member@collabflow.demo`) to verify that project creation/deletion controls are restricted both in the UI and on the backend (`403 Forbidden`).

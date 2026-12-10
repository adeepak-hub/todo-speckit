# API Reference

**Status:** Features 1–5 on `dev`.

All routes are mounted at `/todo` (see `backend/server.js`).

## Endpoints

| Method | Endpoint | Auth | Purpose | Success |
|--------|----------|------|---------|---------|
| `GET` | `/todo/health` | No | Health check | `200 { status: "ok" }` |
| `POST` | `/todo/register` | No | Create an account and session | `201` session payload |
| `POST` | `/todo/login` | No | Sign in (reuses a non-expired session) | `200` session payload |
| `POST` | `/todo/logout` | Yes | Delete the current session | `200 { message }` |
| `GET` | `/todo/lists` | Yes | Caller's lists, A→Z by name | `200 [list]` |
| `POST` | `/todo/lists` | Yes | Create `{ name }` (owner = caller) | `201 list` |
| `PUT` | `/todo/lists/:listId` | Yes | Rename `{ name }` | `200 list` |
| `DELETE` | `/todo/lists/:listId` | Yes | Delete an owned list (and its todos) | `200 { message }` |
| `GET` | `/todo/lists/:listId/todos` | Yes | Todos in an owned list (incomplete first, then oldest) | `200 [todo]` |
| `POST` | `/todo/lists/:listId/todos` | Yes | Add `{ title, dueDate? }` (owner = caller, `completed: false`) | `201 todo` |
| `PUT` | `/todo/todos/:id` | Yes | Update `title`, `completed`, and/or `dueDate` (`null` clears) | `200 todo` |
| `DELETE` | `/todo/todos/:id` | Yes | Delete an owned todo | `200 { message }` |
| `GET` | `/todo/users/:id` | Yes | Own profile only | `200 profile` |
| `PUT` | `/todo/users/:id` | Yes | Update `{ fName, lName, email, username, password? }` | `200 profile` |

**Session payload:** `{ userId, username, email, fName, lName, role, token }`

**List:** `{ id, name, userId, createdAt, updatedAt }`. Another user's list → `404 { message: "List with id=<id> not found." }`; non-numeric id → `400`.

**Todo:** `{ id, listId, title, completed, dueDate, userId, createdAt, updatedAt }` — `dueDate` is `YYYY-MM-DD` or `null`; an invalid date → `400 { message: "Due date must be a valid date in YYYY-MM-DD format." }`. Another user's todo → `404 { message: "Todo with id=<id> not found." }`.

## Conventions

- Flat JSON responses (no `{ success, data }` envelope).
- Errors: `{ "message": "..." }`.
- Authenticated routes: `Authorization: Bearer <token>`; missing, invalid, or expired → `401` with an `Unauthorized…` message.

**Profile:** `{ id, fName, lName, email, username, role, createdAt, updatedAt }` (never the password). Any other user id → `404 { message: "User with id=<id> not found." }`.

# API Reference

**Status:** Features 1–2 on `dev`.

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
| `DELETE` | `/todo/lists/:listId` | Yes | Delete an owned list | `200 { message }` |

**Session payload:** `{ userId, username, email, fName, lName, role, token }`

**List:** `{ id, name, userId, createdAt, updatedAt }`. Another user's list → `404 { message: "List with id=<id> not found." }`; non-numeric id → `400`.

## Conventions

- Flat JSON responses (no `{ success, data }` envelope).
- Errors: `{ "message": "..." }`.
- Authenticated routes: `Authorization: Bearer <token>`; missing, invalid, or expired → `401` with an `Unauthorized…` message.

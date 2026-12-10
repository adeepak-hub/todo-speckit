# API Reference

**Status:** Feature 1 on `dev`.

All routes are mounted at `/todo` (see `backend/server.js`).

## Endpoints

| Method | Endpoint | Auth | Purpose | Success |
|--------|----------|------|---------|---------|
| `GET` | `/todo/health` | No | Health check | `200 { status: "ok" }` |
| `POST` | `/todo/register` | No | Create an account and session | `201` session payload |
| `POST` | `/todo/login` | No | Sign in (reuses a non-expired session) | `200` session payload |
| `POST` | `/todo/logout` | Yes | Delete the current session | `200 { message }` |

**Session payload:** `{ userId, username, email, fName, lName, role, token }`

## Conventions

- Flat JSON responses (no `{ success, data }` envelope).
- Errors: `{ "message": "..." }`.
- Authenticated routes: `Authorization: Bearer <token>`; missing, invalid, or expired → `401` with an `Unauthorized…` message.

# Data Model Reference

**Status:** Feature 1 on `dev`.

## Tables

### `users`
| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `fName` / `lName` | STRING | Required |
| `email` | STRING | Required, unique |
| `username` | STRING(100) | Required, unique, stored lowercase |
| `password` | STRING(255) | bcrypt hash; excluded from default queries |
| `role` | STRING(20) | Default `worker` |

### `sessions`
| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `token` | STRING(512) | JWT |
| `email` | STRING | Owner email at sign-in |
| `expirationDate` | DATE | Created + 24 hours |
| `userId` | INTEGER FK | → `users.id`, cascade delete |

## Associations

- `User hasMany Session` (`sessions`), `Session belongsTo User` (`user`)

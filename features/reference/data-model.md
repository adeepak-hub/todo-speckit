# Data Model Reference

**Status:** Features 1–5 on `dev`.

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

### `lists`
| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `name` | STRING(100) | Required, trimmed |
| `userId` | INTEGER FK | → `users.id`; set from the session |
| `createdAt` / `updatedAt` | DATE | Timestamps |

### `todos`
| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `title` | STRING(255) | Required, trimmed |
| `completed` | BOOLEAN | Default `false` |
| `dueDate` | DATEONLY | Nullable (Feature 5) |
| `listId` | INTEGER FK | → `lists.id`, cascade on list delete |
| `userId` | INTEGER FK | → `users.id`; set from the session |
| `createdAt` / `updatedAt` | DATE | Timestamps |

## Associations

- `User hasMany Session` (`sessions`), `Session belongsTo User` (`user`)
- `User hasMany List` (`lists`), `List belongsTo User` (`user`)
- `List hasMany Todo` (`todos`, cascade), `Todo belongsTo List` (`list`)
- `User hasMany Todo` (`todos`), `Todo belongsTo User` (`user`)

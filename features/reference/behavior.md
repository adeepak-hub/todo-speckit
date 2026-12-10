# Behavior & Rules Reference

**Living snapshot** of product rules currently in force on `dev`.

These files answer: *"What rules does the app enforce right now?"*  
They do **not** authorize new scope — implement only from `features/feature-*.md`.

| File | Role |
|------|------|
| [api.md](./api.md) | Routes / payloads |
| [data-model.md](./data-model.md) | Tables / columns |
| **This file** | Ownership, sort, validation, UI rules |

## Rules in force

| Rule | Enforcement | Provenance |
|------|-------------|------------|
| Sign in with username + password; usernames stored lowercase | `auth.controller.js` | Feature 1 FR-001, FR-006 |
| Passwords hashed with bcrypt (10 rounds); never returned | `auth.controller.js`, `user.model.js` default scope | Feature 1 FR-003 |
| Sessions last 24 hours; login reuses a non-expired session | `auth.controller.js` | Feature 1 FR-005, FR-006 |
| Every protected request resolves `req.user` from the session token | `authorization/authorization.js` | Feature 1 FR-008 |
| Password at least 8 characters; email must match the shared regex | backend validation + `Register.vue` | Feature 1 FR-009 |
| Signed-out users are sent to login; signed-in users skip login/register | `router.js` `authGuard` | Feature 1 US-1.3, US-1.5 |
| A `401` from the API clears `localStorage.user` and opens login | `services/services.js` | Feature 1 US-1.3 |
| Lists belong to one user forever; every query is scoped by `req.user.id` | `authorization/scope.js` `getAccessibleListOrNull` | Feature 2 FR-002, FR-003 |
| Another user's list answers `404`, never `403` | `list.controller.js` | Feature 2 Data Ownership |
| List names trimmed, required, ≤ 100 characters | `list.controller.js`, `Dashboard.vue` | Feature 2 FR-005 |
| Lists sorted alphabetically by name | `list.controller.js`, `Dashboard.vue` | Feature 2 FR-006 |
| `MenuBar` (name + Sign out) shows on every route except login/register | `App.vue`, `MenuBar.vue` | Feature 2 Screen Requirements |
| Todos need an owned parent list; every todo query is scoped by `req.user.id` | `scope.js` `getAccessibleTodoOrNull`, `todo.controller.js` | Feature 3 FR-003, FR-004 |
| Another user's list or todo answers `404` | `todo.controller.js` | Feature 3 Data Ownership |
| Titles trimmed, required, ≤ 255 characters; new todos start incomplete | `todo.controller.js`, `ListItemsDialog.vue` | Feature 3 FR-006, FR-007 |
| Deleting a list deletes its todos | `models/index.js` cascade | Feature 3 FR-008 |
| Todos sorted incomplete first, then by `createdAt` | `todo.controller.js`, `ListItemsDialog.vue` | Feature 3 FR-009 |
| Todo add/edit/delete happen only inside the list-items dialog | `Dashboard.vue`, `ListItemsDialog.vue` | Feature 3 FR-010 |
| Users read and update only their own profile; anyone else's id answers `404` | `scope.js` `getAccessibleUserOrNull` | Feature 4 FR-002, FR-003 |
| Profile fields trimmed and required; username lowercased; password optional (≥ 8 when sent) | `user.controller.js`, `EditProfileDialog.vue` | Feature 4 FR-004 – FR-006 |
| After saving a profile, `localStorage.user` is refreshed and `user-logged-in` is dispatched | `EditProfileDialog.vue` | Feature 4 FR-008 |
| Log out lives only in the profile dropdown; the menu bar has no Sign out button | `MenuBar.vue` | Feature 4 US-4.4 |
| Due dates are optional calendar dates (`YYYY-MM-DD`); `null` clears, omitted leaves unchanged | `todo.controller.js` | Feature 5 FR-002 – FR-006 |
| Incomplete todos due before today (browser's local date) show overdue styling; completed never do | `ListItemsDialog.vue`, `config/validation.js` `isTodoOverdue` | Feature 5 FR-008 |
| Todo order is unchanged by due dates | `todo.controller.js` | Feature 5 FR-007 |

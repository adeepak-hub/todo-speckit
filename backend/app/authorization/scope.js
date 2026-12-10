import db from "../models/index.js";

/**
 * Feature 2 — find a list only when it belongs to the signed-in user.
 * Returns null for a missing list and for another user's list (callers answer 404 either way).
 */
export async function getAccessibleListOrNull(req, listId) {
  return db.list.findOne({ where: { id: listId, userId: req.user.id } });
}

export const listNotFound = (id) => ({ message: `List with id=${id} not found.` });

/**
 * Feature 3 — find a todo only when it belongs to the signed-in user.
 * Returns null for a missing todo and for another user's todo (callers answer 404 either way).
 */
export async function getAccessibleTodoOrNull(req, todoId) {
  return db.todo.findOne({ where: { id: todoId, userId: req.user.id } });
}

export const todoNotFound = (id) => ({ message: `Todo with id=${id} not found.` });

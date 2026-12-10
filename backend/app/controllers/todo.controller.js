import db from "../models/index.js";
import {
  getAccessibleListOrNull,
  getAccessibleTodoOrNull,
  listNotFound,
  todoNotFound,
} from "../authorization/scope.js";
import { clean, isValidDateOnly, parseId } from "../utils/validation.js";

const Todo = db.todo;
const MAX_TITLE_LENGTH = 255;

// Incomplete first, then oldest first.
const TODO_ORDER = [
  ["completed", "ASC"],
  ["createdAt", "ASC"],
  ["id", "ASC"],
];

const DUE_DATE_MESSAGE = "Due date must be a valid date in YYYY-MM-DD format.";

/**
 * Feature 5 — read an optional due date from the body.
 * Returns { value } (a YYYY-MM-DD string or null) or { error }.
 */
function readDueDate(raw) {
  if (raw === null || raw === "") {
    return { value: null };
  }
  if (!isValidDateOnly(raw)) {
    return { error: DUE_DATE_MESSAGE };
  }
  return { value: raw };
}

function validateTitle(title) {
  if (!title) return "Todo title is required.";
  if (title.length > MAX_TITLE_LENGTH) return `Todo title must be ${MAX_TITLE_LENGTH} characters or fewer.`;
  return null;
}

async function ownedListOr404(req, res) {
  const listId = parseId(req.params.listId);
  if (!listId) {
    res.status(400).send({ message: "Invalid list id." });
    return null;
  }

  const list = await getAccessibleListOrNull(req, listId);
  if (!list) {
    res.status(404).send(listNotFound(req.params.listId));
    return null;
  }
  return list;
}

async function ownedTodoOr404(req, res) {
  const todoId = parseId(req.params.id);
  if (!todoId) {
    res.status(400).send({ message: "Invalid todo id." });
    return null;
  }

  const todo = await getAccessibleTodoOrNull(req, todoId);
  if (!todo) {
    res.status(404).send(todoNotFound(req.params.id));
    return null;
  }
  return todo;
}

// GET /todo/lists/:listId/todos
export const findAllForList = async (req, res) => {
  try {
    const list = await ownedListOr404(req, res);
    if (!list) return undefined;

    const todos = await Todo.findAll({ where: { listId: list.id, userId: req.user.id }, order: TODO_ORDER });
    return res.send(todos);
  } catch (err) {
    return res.status(500).send({ message: err.message || "Could not load todos." });
  }
};

// POST /todo/lists/:listId/todos
export const createForList = async (req, res) => {
  try {
    const list = await ownedListOr404(req, res);
    if (!list) return undefined;

    const title = clean(req.body.title);
    const error = validateTitle(title);
    if (error) {
      return res.status(400).send({ message: error });
    }

    let dueDate = null;
    if (req.body.dueDate !== undefined) {
      const parsed = readDueDate(req.body.dueDate);
      if (parsed.error) {
        return res.status(400).send({ message: parsed.error });
      }
      dueDate = parsed.value;
    }

    // listId and userId come from the verified list and session, never from the body.
    const todo = await Todo.create({ title, completed: false, dueDate, listId: list.id, userId: req.user.id });
    return res.status(201).send(todo);
  } catch (err) {
    return res.status(500).send({ message: err.message || "Could not create the todo." });
  }
};

// PUT /todo/todos/:id
export const update = async (req, res) => {
  try {
    const todo = await ownedTodoOr404(req, res);
    if (!todo) return undefined;

    const changes = {};

    if (req.body.title !== undefined) {
      const title = clean(req.body.title);
      const error = validateTitle(title);
      if (error) {
        return res.status(400).send({ message: error });
      }
      changes.title = title;
    }

    if (req.body.completed !== undefined) {
      if (typeof req.body.completed !== "boolean") {
        return res.status(400).send({ message: "Completed must be true or false." });
      }
      changes.completed = req.body.completed;
    }

    // Omitted dueDate leaves it unchanged; null clears it.
    if (req.body.dueDate !== undefined) {
      const parsed = readDueDate(req.body.dueDate);
      if (parsed.error) {
        return res.status(400).send({ message: parsed.error });
      }
      changes.dueDate = parsed.value;
    }

    await todo.update(changes);
    return res.send(todo);
  } catch (err) {
    return res.status(500).send({ message: err.message || "Could not update the todo." });
  }
};

// DELETE /todo/todos/:id
export const remove = async (req, res) => {
  try {
    const todo = await ownedTodoOr404(req, res);
    if (!todo) return undefined;

    await todo.destroy();
    return res.send({ message: "Todo was deleted." });
  } catch (err) {
    return res.status(500).send({ message: err.message || "Could not delete the todo." });
  }
};

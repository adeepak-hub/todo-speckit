import db from "../models/index.js";
import { getAccessibleListOrNull, listNotFound } from "../authorization/scope.js";
import { clean, parseId } from "../utils/validation.js";

const List = db.list;
const MAX_NAME_LENGTH = 100;

function validateName(name) {
  if (!name) return "List name is required.";
  if (name.length > MAX_NAME_LENGTH) return `List name must be ${MAX_NAME_LENGTH} characters or fewer.`;
  return null;
}

// GET /todo/lists
export const findAll = async (req, res) => {
  try {
    const lists = await List.findAll({ where: { userId: req.user.id }, order: [["name", "ASC"]] });
    return res.send(lists);
  } catch (err) {
    return res.status(500).send({ message: err.message || "Could not load lists." });
  }
};

// POST /todo/lists
export const create = async (req, res) => {
  const name = clean(req.body.name);
  const error = validateName(name);
  if (error) {
    return res.status(400).send({ message: error });
  }

  try {
    // userId always comes from the session, never from the request body.
    const list = await List.create({ name, userId: req.user.id });
    return res.status(201).send(list);
  } catch (err) {
    return res.status(500).send({ message: err.message || "Could not create the list." });
  }
};

// PUT /todo/lists/:listId
export const update = async (req, res) => {
  const listId = parseId(req.params.listId);
  if (!listId) {
    return res.status(400).send({ message: "Invalid list id." });
  }

  const name = clean(req.body.name);
  const error = validateName(name);
  if (error) {
    return res.status(400).send({ message: error });
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);
    if (!list) {
      return res.status(404).send(listNotFound(req.params.listId));
    }

    await list.update({ name });
    return res.send(list);
  } catch (err) {
    return res.status(500).send({ message: err.message || "Could not rename the list." });
  }
};

// DELETE /todo/lists/:listId
export const remove = async (req, res) => {
  const listId = parseId(req.params.listId);
  if (!listId) {
    return res.status(400).send({ message: "Invalid list id." });
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);
    if (!list) {
      return res.status(404).send(listNotFound(req.params.listId));
    }

    await list.destroy();
    return res.send({ message: "List was deleted." });
  } catch (err) {
    return res.status(500).send({ message: err.message || "Could not delete the list." });
  }
};

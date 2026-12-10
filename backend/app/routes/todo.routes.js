import { Router } from "express";
import { authenticate } from "../authorization/authorization.js";
import { findAllForList, createForList, update, remove } from "../controllers/todo.controller.js";

const router = Router();

router.get("/lists/:listId/todos", authenticate, findAllForList);
router.post("/lists/:listId/todos", authenticate, createForList);
router.put("/todos/:id", authenticate, update);
router.delete("/todos/:id", authenticate, remove);

export default router;

import { Router } from "express";
import { authenticate } from "../authorization/authorization.js";
import { findAll, create, update, remove } from "../controllers/list.controller.js";

const router = Router();

router.get("/lists", authenticate, findAll);
router.post("/lists", authenticate, create);
router.put("/lists/:listId", authenticate, update);
router.delete("/lists/:listId", authenticate, remove);

export default router;

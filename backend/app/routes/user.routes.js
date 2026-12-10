import { Router } from "express";
import { authenticate } from "../authorization/authorization.js";
import { findOne, update } from "../controllers/user.controller.js";

const router = Router();

router.get("/users/:id", authenticate, findOne);
router.put("/users/:id", authenticate, update);

export default router;

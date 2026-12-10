import jwt from "jsonwebtoken";
import { Op } from "sequelize";
import db from "../models/index.js";
import authConfig from "../config/auth.config.js";

export const UNAUTHORIZED_MESSAGE = "Unauthorized! Please sign in again.";

function readBearerToken(req) {
  const header = req.get("authorization") || "";
  const [scheme, token] = header.split(" ");
  return scheme === "Bearer" && token ? token.trim() : null;
}

/**
 * Feature 1 — require a valid, unexpired session.
 * Sets `req.user` (id, username, email, role) and `req.authSession` for downstream handlers.
 */
export async function authenticate(req, res, next) {
  const token = readBearerToken(req);

  if (!token) {
    return res.status(401).send({ message: UNAUTHORIZED_MESSAGE });
  }

  try {
    jwt.verify(token, authConfig.secret);
  } catch {
    return res.status(401).send({ message: UNAUTHORIZED_MESSAGE });
  }

  try {
    const session = await db.session.findOne({
      where: { token, expirationDate: { [Op.gt]: new Date() } },
    });

    if (!session) {
      return res.status(401).send({ message: UNAUTHORIZED_MESSAGE });
    }

    const user = await db.user.findByPk(session.userId);

    if (!user) {
      return res.status(401).send({ message: UNAUTHORIZED_MESSAGE });
    }

    req.user = { id: user.id, username: user.username, email: user.email, role: user.role };
    req.authSession = session;
    return next();
  } catch (err) {
    return res.status(500).send({ message: err.message || "Could not verify session." });
  }
}

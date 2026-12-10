import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Op } from "sequelize";
import db from "../models/index.js";
import authConfig from "../config/auth.config.js";
import { clean, isValidEmail, MIN_PASSWORD_LENGTH } from "../utils/validation.js";

const SALT_ROUNDS = 10;
const SESSION_TTL_SECONDS = 24 * 60 * 60;

const User = db.user;
const Session = db.session;

function sessionPayload(user, session) {
  return {
    userId: user.id,
    username: user.username,
    email: user.email,
    fName: user.fName,
    lName: user.lName,
    role: user.role,
    token: session.token,
  };
}

/** Reuse a non-expired session for the user, or create a new 24-hour session. */
async function findOrCreateSession(user) {
  const existing = await Session.findOne({
    where: { userId: user.id, expirationDate: { [Op.gt]: new Date() } },
    order: [["expirationDate", "DESC"]],
  });

  if (existing) {
    return existing;
  }

  const token = jwt.sign({ id: user.id }, authConfig.secret, {
    expiresIn: SESSION_TTL_SECONDS,
    jwtid: crypto.randomUUID(),
  });

  return Session.create({
    token,
    email: user.email,
    expirationDate: new Date(Date.now() + SESSION_TTL_SECONDS * 1000),
    userId: user.id,
  });
}

function validateRegistration({ fName, lName, email, username, password }) {
  if (!fName) return "First name is required.";
  if (!lName) return "Last name is required.";
  if (!email) return "Email is required.";
  if (!isValidEmail(email)) return "Enter a valid email address.";
  if (!username) return "Username is required.";
  if (!password) return "Password is required.";
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  return null;
}

// POST /todo/register
export const register = async (req, res) => {
  const fields = {
    fName: clean(req.body.fName),
    lName: clean(req.body.lName),
    email: clean(req.body.email),
    username: clean(req.body.username).toLowerCase(),
    password: typeof req.body.password === "string" ? req.body.password : "",
  };

  const error = validateRegistration(fields);
  if (error) {
    return res.status(400).send({ message: error });
  }

  try {
    if (await User.findOne({ where: { username: fields.username } })) {
      return res.status(400).send({ message: "Username is already taken." });
    }

    if (await User.findOne({ where: { email: fields.email } })) {
      return res.status(400).send({ message: "Email is already registered." });
    }

    const user = await User.create({
      ...fields,
      password: await bcrypt.hash(fields.password, SALT_ROUNDS),
      role: "worker",
    });

    const session = await findOrCreateSession(user);
    return res.status(201).send(sessionPayload(user, session));
  } catch (err) {
    return res.status(500).send({ message: err.message || "Could not create the account." });
  }
};

// POST /todo/login
export const login = async (req, res) => {
  const username = clean(req.body.username).toLowerCase();
  const password = typeof req.body.password === "string" ? req.body.password : "";

  if (!username) {
    return res.status(400).send({ message: "Username is required." });
  }
  if (!password) {
    return res.status(400).send({ message: "Password is required." });
  }

  try {
    const user = await User.scope("withPassword").findOne({ where: { username } });
    const matches = user ? await bcrypt.compare(password, user.password) : false;

    if (!matches) {
      return res.status(401).send({ message: "Invalid username or password." });
    }

    const session = await findOrCreateSession(user);
    return res.status(200).send(sessionPayload(user, session));
  } catch (err) {
    return res.status(500).send({ message: err.message || "Could not sign in." });
  }
};

// POST /todo/logout (authenticated)
export const logout = async (req, res) => {
  try {
    await Session.destroy({ where: { id: req.authSession.id } });
    return res.status(200).send({ message: "Signed out." });
  } catch (err) {
    return res.status(500).send({ message: err.message || "Could not sign out." });
  }
};

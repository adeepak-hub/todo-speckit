import bcrypt from "bcryptjs";
import { Op } from "sequelize";
import db from "../models/index.js";
import { getAccessibleUserOrNull, userNotFound } from "../authorization/scope.js";
import { clean, isValidEmail, parseId, MIN_PASSWORD_LENGTH } from "../utils/validation.js";

const User = db.user;
const SALT_ROUNDS = 10;

function profile(user) {
  return {
    id: user.id,
    fName: user.fName,
    lName: user.lName,
    email: user.email,
    username: user.username,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

async function ownUserOr404(req, res) {
  const userId = parseId(req.params.id);
  if (!userId) {
    res.status(400).send({ message: "Invalid user id." });
    return null;
  }

  const user = await getAccessibleUserOrNull(req, userId);
  if (!user) {
    res.status(404).send(userNotFound(req.params.id));
    return null;
  }
  return user;
}

function validateProfile({ fName, lName, email, username }, password) {
  if (password !== undefined && password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (!fName) return "First name is required.";
  if (!lName) return "Last name is required.";
  if (!email) return "Email is required.";
  if (!isValidEmail(email)) return "Enter a valid email address.";
  if (!username) return "Username is required.";
  return null;
}

// GET /todo/users/:id
export const findOne = async (req, res) => {
  try {
    const user = await ownUserOr404(req, res);
    if (!user) return undefined;
    return res.send(profile(user));
  } catch (err) {
    return res.status(500).send({ message: err.message || "Could not load the profile." });
  }
};

// PUT /todo/users/:id
export const update = async (req, res) => {
  try {
    const user = await ownUserOr404(req, res);
    if (!user) return undefined;

    const fields = {
      fName: clean(req.body.fName),
      lName: clean(req.body.lName),
      email: clean(req.body.email),
      username: clean(req.body.username).toLowerCase(),
    };
    // Password is optional: omit it (or send an empty string) to keep the current one.
    const password =
      typeof req.body.password === "string" && req.body.password !== "" ? req.body.password : undefined;

    const error = validateProfile(fields, password);
    if (error) {
      return res.status(400).send({ message: error });
    }

    const others = { id: { [Op.ne]: user.id } };
    if (await User.findOne({ where: { username: fields.username, ...others } })) {
      return res.status(400).send({ message: "Username is already taken." });
    }
    if (await User.findOne({ where: { email: fields.email, ...others } })) {
      return res.status(400).send({ message: "Email is already registered." });
    }

    const changes = { ...fields };
    if (password !== undefined) {
      changes.password = await bcrypt.hash(password, SALT_ROUNDS);
    }

    await user.update(changes);
    await user.reload();
    return res.send(profile(user));
  } catch (err) {
    return res.status(500).send({ message: err.message || "Could not update the profile." });
  }
};

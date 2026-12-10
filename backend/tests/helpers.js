import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";

/** Rebuild every table in the test database. */
export const syncTestDatabase = async () => {
  await db.sequelize.sync({ force: true });
};

/** Close the Sequelize pool so Jest can exit. */
export const closeTestDatabase = async () => {
  await db.sequelize.close();
};

let userCounter = 0;

export const buildUser = (overrides = {}) => {
  userCounter += 1;
  return {
    fName: "Jane",
    lName: "Doe",
    email: `user${userCounter}@example.com`,
    username: `user${userCounter}`,
    password: "password123",
    ...overrides,
  };
};

/** Register a user through the API; returns the response body (session payload) and the input. */
export const registerUser = async (overrides = {}) => {
  const input = buildUser(overrides);
  const res = await request(app).post("/todo/register").send(input);
  return { res, input, user: res.body, token: res.body.token };
};

export const authHeader = (token) => ({ Authorization: `Bearer ${token}` });

export { app, db, request };

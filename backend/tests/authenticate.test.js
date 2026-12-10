/**
 * Feature 1 — User Authentication & Session Management (authenticate middleware)
 * Spec: features/feature-1-user-auth.md
 */
import express from "express";
import { app, db, request, registerUser, authHeader, syncTestDatabase, closeTestDatabase } from "./helpers.js";
import { authenticate } from "../app/authorization/authorization.js";

// Minimal protected route used to exercise the middleware on its own.
const protectedApp = express();
protectedApp.get("/protected", authenticate, (req, res) => res.json({ user: req.user }));

beforeEach(async () => {
  await syncTestDatabase();
});

afterAll(async () => {
  await closeTestDatabase();
});

describe("Feature 1 — User Authentication & Session Management", () => {
  describe("US-1.3 — Stay signed in across page loads", () => {
    it("API request includes session token", async () => {
      const { token, user } = await registerUser();
      const res = await request(protectedApp).get("/protected").set(authHeader(token));

      expect(res.status).toBe(200);
      expect(res.body.user.id).toBe(user.userId);
    });

    it("Protected API request succeeds with a valid session", async () => {
      const a = await registerUser();
      const b = await registerUser();
      await request(app).post("/todo/lists").set(authHeader(a.token)).send({ name: "A list" });
      await request(app).post("/todo/lists").set(authHeader(b.token)).send({ name: "B list" });

      const res = await request(app).get("/todo/lists").set(authHeader(a.token));

      expect(res.status).toBe(200);
      expect(res.body.map((list) => list.name)).toEqual(["A list"]);
    });

    it("Expired or invalid session token", async () => {
      const { token } = await registerUser();
      await db.session.update({ expirationDate: new Date(Date.now() - 1000) }, { where: { token } });

      const expired = await request(protectedApp).get("/protected").set(authHeader(token));
      expect(expired.status).toBe(401);
      expect(expired.body.message).toMatch(/Unauthorized/);

      const invalid = await request(protectedApp).get("/protected").set(authHeader("not-a-real-token"));
      expect(invalid.status).toBe(401);
      expect(invalid.body.message).toMatch(/Unauthorized/);
    });
  });

  describe("US-1.5 — Block unauthenticated access", () => {
    it("Unauthenticated user accesses a protected route", async () => {
      const res = await request(protectedApp).get("/protected");

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Unauthorized/);
    });
  });
});

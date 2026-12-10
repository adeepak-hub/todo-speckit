/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import { app, db, request, registerUser, buildUser, authHeader, syncTestDatabase, closeTestDatabase } from "./helpers.js";

beforeEach(async () => {
  await syncTestDatabase();
});

afterAll(async () => {
  await closeTestDatabase();
});

describe("Feature 1 — User Authentication & Session Management", () => {
  describe("US-1.1 — Registration", () => {
    it("User registers with valid information", async () => {
      const input = buildUser({ username: "JDoe", email: "jane@example.com" });
      const res = await request(app).post("/todo/register").send(input);

      expect(res.status).toBe(201);
      expect(res.body).toEqual(
        expect.objectContaining({
          userId: expect.any(Number),
          username: "jdoe",
          email: "jane@example.com",
          fName: "Jane",
          lName: "Doe",
          role: "worker",
          token: expect.any(String),
        })
      );
      expect(res.body.password).toBeUndefined();

      const stored = await db.user.scope("withPassword").findByPk(res.body.userId);
      expect(stored.username).toBe("jdoe");
      expect(stored.password).not.toBe(input.password);
      expect(stored.password.startsWith("$2")).toBe(true);
    });

    it("User submits registration with missing email", async () => {
      const res = await request(app).post("/todo/register").send(buildUser({ email: "" }));

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Email is required." });
      expect(await db.user.count()).toBe(0);
    });

    it("User submits registration with password too short", async () => {
      const res = await request(app).post("/todo/register").send(buildUser({ password: "short" }));

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Password must be at least 8 characters." });
    });

    it("User registers with a duplicate username", async () => {
      await registerUser({ username: "jdoe" });
      const res = await request(app).post("/todo/register").send(buildUser({ username: "jdoe" }));

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Username is already taken." });
    });

    it("User registers with a duplicate email", async () => {
      await registerUser({ email: "jane@example.com" });
      const res = await request(app).post("/todo/register").send(buildUser({ email: "jane@example.com" }));

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Email is already registered." });
    });
  });

  describe("US-1.2 — Sign in", () => {
    it("User signs in with valid credentials", async () => {
      await registerUser({ username: "jdoe", password: "password123" });
      const res = await request(app).post("/todo/login").send({ username: "jdoe", password: "password123" });

      expect(res.status).toBe(200);
      expect(res.body).toEqual(
        expect.objectContaining({ userId: expect.any(Number), username: "jdoe", token: expect.any(String), role: "worker" })
      );
      expect(await db.session.count({ where: { token: res.body.token } })).toBe(1);

      // A second sign in reuses the non-expired session.
      const again = await request(app).post("/todo/login").send({ username: "jdoe", password: "password123" });
      expect(again.body.token).toBe(res.body.token);
      expect(await db.session.count()).toBe(1);
    });

    it("User signs in with invalid password", async () => {
      await registerUser({ username: "jdoe" });
      const res = await request(app).post("/todo/login").send({ username: "jdoe", password: "wrongpassword" });

      expect(res.status).toBe(401);
      expect(res.body).toEqual({ message: "Invalid username or password." });
    });

    it("User signs in with missing username", async () => {
      const res = await request(app).post("/todo/login").send({ username: "  ", password: "password123" });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Username is required." });
    });

    it("User signs in with missing password", async () => {
      const res = await request(app).post("/todo/login").send({ username: "jdoe", password: "" });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Password is required." });
    });
  });

  describe("US-1.4 — Sign out", () => {
    it("User signs out", async () => {
      const { token } = await registerUser();
      const res = await request(app).post("/todo/logout").set(authHeader(token));

      expect(res.status).toBe(200);
      expect(await db.session.count({ where: { token } })).toBe(0);

      const reuse = await request(app).post("/todo/logout").set(authHeader(token));
      expect(reuse.status).toBe(401);
    });
  });
});

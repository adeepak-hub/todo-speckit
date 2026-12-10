/**
 * Feature 4 — User Profile Management
 * Spec: features/feature-4-user-profile-management.md
 */
import bcrypt from "bcryptjs";
import { app, db, request, registerUser, authHeader, syncTestDatabase, closeTestDatabase } from "./helpers.js";

let userA;
let userB;

const validProfile = (overrides = {}) => ({
  fName: "Janet",
  lName: "Doe",
  email: "janet@example.com",
  username: "janet",
  ...overrides,
});

beforeEach(async () => {
  await syncTestDatabase();
  userA = await registerUser({ username: "usera", email: "a@example.com" });
  userB = await registerUser({ username: "userb", email: "b@example.com" });
});

afterAll(async () => {
  await closeTestDatabase();
});

describe("Feature 4 — User Profile Management", () => {
  describe("US-4.2 — Edit profile", () => {
    it("User saves profile changes", async () => {
      const res = await request(app)
        .put(`/todo/users/${userA.user.userId}`)
        .set(authHeader(userA.token))
        .send(validProfile({ username: "  JanetD  " }));

      expect(res.status).toBe(200);
      expect(res.body).toEqual(
        expect.objectContaining({ id: userA.user.userId, fName: "Janet", email: "janet@example.com", username: "janetd", role: "worker" })
      );
      expect(res.body.password).toBeUndefined();
    });

    it("Optional password updates the stored hash", async () => {
      const res = await request(app)
        .put(`/todo/users/${userA.user.userId}`)
        .set(authHeader(userA.token))
        .send(validProfile({ password: "newpassword123" }));

      expect(res.status).toBe(200);
      const stored = await db.user.scope("withPassword").findByPk(userA.user.userId);
      expect(await bcrypt.compare("newpassword123", stored.password)).toBe(true);
    });

    it("User fetches their own profile", async () => {
      const res = await request(app).get(`/todo/users/${userA.user.userId}`).set(authHeader(userA.token));

      expect(res.status).toBe(200);
      expect(res.body).toEqual(
        expect.objectContaining({ id: userA.user.userId, fName: "Jane", lName: "Doe", email: "a@example.com", username: "usera" })
      );
      expect(res.body.password).toBeUndefined();
    });

    it("User attempts to fetch another user's profile", async () => {
      const res = await request(app).get(`/todo/users/${userB.user.userId}`).set(authHeader(userA.token));

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: `User with id=${userB.user.userId} not found.` });
    });

    it("User attempts to update another user's profile", async () => {
      const res = await request(app)
        .put(`/todo/users/${userB.user.userId}`)
        .set(authHeader(userA.token))
        .send(validProfile());

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: `User with id=${userB.user.userId} not found.` });
      expect((await db.user.findByPk(userB.user.userId)).fName).toBe("Jane");
    });

    it("Unauthenticated profile API request", async () => {
      const res = await request(app).get("/todo/users/1");

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Unauthorized/);
    });

    it("Profile update rejects a password that is too short", async () => {
      const res = await request(app)
        .put(`/todo/users/${userA.user.userId}`)
        .set(authHeader(userA.token))
        .send({ password: "short" });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Password must be at least 8 characters." });
    });

    it("Profile update rejects missing required fields", async () => {
      const body = validProfile();
      delete body.fName;
      const res = await request(app).put(`/todo/users/${userA.user.userId}`).set(authHeader(userA.token)).send(body);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "First name is required." });
      expect((await db.user.findByPk(userA.user.userId)).email).toBe("a@example.com");
    });

    it("Profile update rejects a duplicate username", async () => {
      const res = await request(app)
        .put(`/todo/users/${userA.user.userId}`)
        .set(authHeader(userA.token))
        .send(validProfile({ username: "userb" }));

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Username is already taken." });
      expect((await db.user.findByPk(userB.user.userId)).username).toBe("userb");
    });

    it("Profile update rejects a duplicate email", async () => {
      const res = await request(app)
        .put(`/todo/users/${userA.user.userId}`)
        .set(authHeader(userA.token))
        .send(validProfile({ email: "b@example.com" }));

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Email is already registered." });
      expect((await db.user.findByPk(userB.user.userId)).email).toBe("b@example.com");
    });

    it("Unauthenticated profile update API request", async () => {
      const res = await request(app).put("/todo/users/1").send(validProfile());

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Unauthorized/);
    });
  });
});

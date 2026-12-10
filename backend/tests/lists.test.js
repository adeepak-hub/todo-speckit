/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import { app, db, request, registerUser, authHeader, syncTestDatabase, closeTestDatabase } from "./helpers.js";

let userA;
let userB;

const createList = (token, name) => request(app).post("/todo/lists").set(authHeader(token)).send({ name });

beforeEach(async () => {
  await syncTestDatabase();
  userA = await registerUser();
  userB = await registerUser();
});

afterAll(async () => {
  await closeTestDatabase();
});

describe("Feature 2 — Todo List Management", () => {
  describe("US-2.1 — Create todo lists", () => {
    it("User creates a new list", async () => {
      const res = await createList(userA.token, "  Groceries  ");

      expect(res.status).toBe(201);
      expect(res.body).toEqual(expect.objectContaining({ id: expect.any(Number), name: "Groceries", userId: userA.user.userId }));
    });

    it("User creates a list with an empty name", async () => {
      const res = await createList(userA.token, "   ");

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "List name is required." });
      expect(await db.list.count()).toBe(0);
    });

    it("User creates a list with a name that is too long", async () => {
      const res = await createList(userA.token, "x".repeat(101));

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "List name must be 100 characters or fewer." });
    });
  });

  describe("US-2.2 — View my lists", () => {
    it("Dashboard loads with existing lists", async () => {
      await createList(userA.token, "Work");
      await createList(userA.token, "Personal");

      const res = await request(app).get("/todo/lists").set(authHeader(userA.token));

      expect(res.status).toBe(200);
      expect(res.body.map((list) => list.name)).toEqual(["Personal", "Work"]);
    });

    it("User cannot see another user's lists", async () => {
      await createList(userB.token, "Secret Project");
      await createList(userA.token, "Mine");

      const res = await request(app).get("/todo/lists").set(authHeader(userA.token));

      expect(res.status).toBe(200);
      expect(res.body.map((list) => list.name)).toEqual(["Mine"]);
      expect(res.body.every((list) => list.userId === userA.user.userId)).toBe(true);
    });
  });

  describe("US-2.4 — Rename and delete lists", () => {
    it("User renames a list", async () => {
      const created = await createList(userA.token, "Groceries");
      const res = await request(app)
        .put(`/todo/lists/${created.body.id}`)
        .set(authHeader(userA.token))
        .send({ name: "Shopping" });

      expect(res.status).toBe(200);
      expect(res.body).toEqual(expect.objectContaining({ id: created.body.id, name: "Shopping" }));
    });

    it("User deletes a list", async () => {
      const created = await createList(userA.token, "Groceries");
      const res = await request(app).delete(`/todo/lists/${created.body.id}`).set(authHeader(userA.token));

      expect([200, 204]).toContain(res.status);
      expect(await db.list.findByPk(created.body.id)).toBeNull();
    });
  });

  describe("US-2.5 — Private lists only", () => {
    it("User attempts to rename another user's list", async () => {
      const theirs = await createList(userB.token, "Theirs");
      const res = await request(app)
        .put(`/todo/lists/${theirs.body.id}`)
        .set(authHeader(userA.token))
        .send({ name: "Hijacked" });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: `List with id=${theirs.body.id} not found.` });
      expect((await db.list.findByPk(theirs.body.id)).name).toBe("Theirs");
    });

    it("User attempts to delete another user's list", async () => {
      const theirs = await createList(userB.token, "Theirs");
      const res = await request(app).delete(`/todo/lists/${theirs.body.id}`).set(authHeader(userA.token));

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: `List with id=${theirs.body.id} not found.` });
      expect(await db.list.findByPk(theirs.body.id)).not.toBeNull();
    });

    it("Client cannot assign a list to another user on create", async () => {
      const res = await request(app)
        .post("/todo/lists")
        .set(authHeader(userA.token))
        .send({ name: "Groceries", userId: userB.user.userId });

      expect(res.status).toBe(201);
      expect(res.body.userId).toBe(userA.user.userId);
      expect((await db.list.findByPk(res.body.id)).userId).toBe(userA.user.userId);
    });

    it("Unauthenticated API request to lists", async () => {
      const res = await request(app).get("/todo/lists");

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Unauthorized/);
    });

    it("Invalid list id returns 400", async () => {
      const res = await request(app).put("/todo/lists/abc").set(authHeader(userA.token)).send({ name: "X" });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Invalid list id." });
    });
  });
});

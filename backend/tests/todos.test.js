/**
 * Feature 3 — Todo List Item Management
 * Spec: features/feature-3-todo-list-item-management.md
 * Feature 5 — Todo Due Date
 * Spec: features/feature-5-todo-due-date.md
 */
import { app, db, request, registerUser, authHeader, syncTestDatabase, closeTestDatabase } from "./helpers.js";

let userA;
let userB;

const createList = async (token, name) =>
  (await request(app).post("/todo/lists").set(authHeader(token)).send({ name })).body;
const createTodo = (token, listId, body) =>
  request(app).post(`/todo/lists/${listId}/todos`).set(authHeader(token)).send(body);
const getTodos = (token, listId) => request(app).get(`/todo/lists/${listId}/todos`).set(authHeader(token));

beforeEach(async () => {
  await syncTestDatabase();
  userA = await registerUser();
  userB = await registerUser();
});

afterAll(async () => {
  await closeTestDatabase();
});

describe("Feature 3 — Todo List Item Management", () => {
  describe("US-3.1 — Add tasks to a list", () => {
    it("User adds a todo to a list via dialog", async () => {
      const groceries = await createList(userA.token, "Groceries");
      const res = await createTodo(userA.token, groceries.id, { title: "  Buy milk  " });

      expect(res.status).toBe(201);
      expect(res.body).toEqual(
        expect.objectContaining({
          id: expect.any(Number),
          title: "Buy milk",
          completed: false,
          userId: userA.user.userId,
          listId: groceries.id,
        })
      );
    });

    it("User adds a todo with an empty title", async () => {
      const groceries = await createList(userA.token, "Groceries");
      const res = await createTodo(userA.token, groceries.id, { title: "   " });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Todo title is required." });
      expect(await db.todo.count()).toBe(0);
    });

    it("Todo title longer than 255 characters is rejected", async () => {
      const groceries = await createList(userA.token, "Groceries");
      const res = await createTodo(userA.token, groceries.id, { title: "x".repeat(256) });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Todo title must be 255 characters or fewer." });
    });
  });

  describe("US-3.2 — View tasks in a list", () => {
    it("User only sees their own todos when opening items", async () => {
      const mine = await createList(userA.token, "Work");
      const theirs = await createList(userB.token, "Work");
      await createTodo(userA.token, mine.id, { title: "My task" });
      await createTodo(userB.token, theirs.id, { title: "Their task" });

      const res = await getTodos(userA.token, mine.id);

      expect(res.status).toBe(200);
      expect(res.body.map((todo) => todo.title)).toEqual(["My task"]);
    });

    it("Todos are ordered incomplete first, then oldest first", async () => {
      const work = await createList(userA.token, "Work");
      const first = (await createTodo(userA.token, work.id, { title: "First" })).body;
      await createTodo(userA.token, work.id, { title: "Second" });
      await request(app).put(`/todo/todos/${first.id}`).set(authHeader(userA.token)).send({ completed: true });

      const res = await getTodos(userA.token, work.id);

      expect(res.body.map((todo) => todo.title)).toEqual(["Second", "First"]);
    });
  });

  describe("US-3.3 — Complete tasks", () => {
    it("User marks a todo as complete", async () => {
      const list = await createList(userA.token, "Groceries");
      const todo = (await createTodo(userA.token, list.id, { title: "Buy milk" })).body;

      const res = await request(app).put(`/todo/todos/${todo.id}`).set(authHeader(userA.token)).send({ completed: true });

      expect(res.status).toBe(200);
      expect(res.body.completed).toBe(true);
    });

    it("User marks a completed todo as incomplete", async () => {
      const list = await createList(userA.token, "Groceries");
      const todo = (await createTodo(userA.token, list.id, { title: "Buy milk" })).body;
      await request(app).put(`/todo/todos/${todo.id}`).set(authHeader(userA.token)).send({ completed: true });

      const res = await request(app).put(`/todo/todos/${todo.id}`).set(authHeader(userA.token)).send({ completed: false });

      expect(res.status).toBe(200);
      expect(res.body.completed).toBe(false);
    });
  });

  describe("US-3.4 — Edit and remove tasks", () => {
    it("User edits a todo title", async () => {
      const list = await createList(userA.token, "Groceries");
      const todo = (await createTodo(userA.token, list.id, { title: "Buy milk" })).body;

      const res = await request(app).put(`/todo/todos/${todo.id}`).set(authHeader(userA.token)).send({ title: "Buy oat milk" });

      expect(res.status).toBe(200);
      expect(res.body.title).toBe("Buy oat milk");
    });

    it("User deletes a todo", async () => {
      const list = await createList(userA.token, "Groceries");
      const todo = (await createTodo(userA.token, list.id, { title: "Buy milk" })).body;

      const res = await request(app).delete(`/todo/todos/${todo.id}`).set(authHeader(userA.token));

      expect([200, 204]).toContain(res.status);
      expect(await db.todo.findByPk(todo.id)).toBeNull();
    });
  });

  describe("US-3.5 — Private items only", () => {
    it("User cannot read todos in another user's list", async () => {
      const secret = await createList(userB.token, "Secret");
      await createTodo(userB.token, secret.id, { title: "Hidden task" });

      const res = await getTodos(userA.token, secret.id);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: `List with id=${secret.id} not found.` });
    });

    it("User attempts to add a todo to another user's list", async () => {
      const theirs = await createList(userB.token, "Theirs");
      const res = await createTodo(userA.token, theirs.id, { title: "Intruder task" });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: `List with id=${theirs.id} not found.` });
      expect(await db.todo.count()).toBe(0);
    });

    it("User attempts to rename another user's todo", async () => {
      const theirs = await createList(userB.token, "Theirs");
      const todo = (await createTodo(userB.token, theirs.id, { title: "Theirs" })).body;

      const res = await request(app).put(`/todo/todos/${todo.id}`).set(authHeader(userA.token)).send({ title: "Hijacked" });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: `Todo with id=${todo.id} not found.` });
      expect((await db.todo.findByPk(todo.id)).title).toBe("Theirs");
    });

    it("User attempts to delete another user's todo", async () => {
      const theirs = await createList(userB.token, "Theirs");
      const todo = (await createTodo(userB.token, theirs.id, { title: "Theirs" })).body;

      const res = await request(app).delete(`/todo/todos/${todo.id}`).set(authHeader(userA.token));

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: `Todo with id=${todo.id} not found.` });
      expect(await db.todo.findByPk(todo.id)).not.toBeNull();
    });

    it("Client cannot assign a todo to another user on create", async () => {
      const groceries = await createList(userA.token, "Groceries");
      const res = await createTodo(userA.token, groceries.id, { title: "Buy milk", userId: userB.user.userId });

      expect(res.status).toBe(201);
      expect(res.body.userId).toBe(userA.user.userId);
      expect((await db.todo.findByPk(res.body.id)).userId).toBe(userA.user.userId);
    });

    it("Unauthenticated API request for todos", async () => {
      const res = await request(app).get("/todo/lists/1/todos");

      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/Unauthorized/);
    });
  });

  describe("US-3.6 — Lists carry their items", () => {
    it("Deleting a list removes its todos", async () => {
      const groceries = await createList(userA.token, "Groceries");
      await createTodo(userA.token, groceries.id, { title: "Buy milk" });
      await createTodo(userA.token, groceries.id, { title: "Buy eggs" });

      const res = await request(app).delete(`/todo/lists/${groceries.id}`).set(authHeader(userA.token));

      expect([200, 204]).toContain(res.status);
      expect(await db.todo.count({ where: { listId: groceries.id } })).toBe(0);
      expect((await getTodos(userA.token, groceries.id)).status).toBe(404);
    });
  });
});

describe("Feature 5 — Todo Due Date", () => {
  let list;

  beforeEach(async () => {
    list = await createList(userA.token, "Groceries");
  });

  describe("US-5.1 — Set a due date when creating a todo", () => {
    it("User adds a todo with a due date", async () => {
      const res = await createTodo(userA.token, list.id, { title: "Buy milk", dueDate: "2026-07-15" });

      expect(res.status).toBe(201);
      expect(res.body.dueDate).toBe("2026-07-15");

      const listed = await getTodos(userA.token, list.id);
      expect(listed.body[0].dueDate).toBe("2026-07-15");
    });

    it("User adds a todo without a due date", async () => {
      const res = await createTodo(userA.token, list.id, { title: "Buy milk" });

      expect(res.status).toBe(201);
      expect(res.body.dueDate).toBeNull();
    });

    it("API rejects an invalid due date on create", async () => {
      const res = await createTodo(userA.token, list.id, { title: "Task", dueDate: "not-a-date" });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Due date must be a valid date in YYYY-MM-DD format." });
      expect(await db.todo.count()).toBe(0);
    });
  });

  describe("US-5.3 — Edit or clear a due date", () => {
    it("User sets a due date when editing a todo", async () => {
      const todo = (await createTodo(userA.token, list.id, { title: "Buy milk" })).body;
      const res = await request(app).put(`/todo/todos/${todo.id}`).set(authHeader(userA.token)).send({ dueDate: "2026-07-20" });

      expect(res.status).toBe(200);
      expect(res.body.dueDate).toBe("2026-07-20");
    });

    it("User clears a due date when editing a todo", async () => {
      const todo = (await createTodo(userA.token, list.id, { title: "Buy milk", dueDate: "2026-07-20" })).body;
      const res = await request(app).put(`/todo/todos/${todo.id}`).set(authHeader(userA.token)).send({ dueDate: null });

      expect(res.status).toBe(200);
      expect(res.body.dueDate).toBeNull();
    });

    it("Omitting dueDate on update leaves it unchanged", async () => {
      const todo = (await createTodo(userA.token, list.id, { title: "Buy milk", dueDate: "2026-07-20" })).body;
      const res = await request(app).put(`/todo/todos/${todo.id}`).set(authHeader(userA.token)).send({ title: "Buy oat milk" });

      expect(res.status).toBe(200);
      expect(res.body.dueDate).toBe("2026-07-20");
    });

    it("API rejects an invalid due date on update", async () => {
      const todo = (await createTodo(userA.token, list.id, { title: "Buy milk", dueDate: "2026-07-20" })).body;
      const res = await request(app).put(`/todo/todos/${todo.id}`).set(authHeader(userA.token)).send({ dueDate: "2026-99-99" });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: "Due date must be a valid date in YYYY-MM-DD format." });
      expect((await db.todo.findByPk(todo.id)).dueDate).toBe("2026-07-20");
    });

    it("User cannot set due date on another user's todo", async () => {
      const theirs = await createList(userB.token, "Theirs");
      const todo = (await createTodo(userB.token, theirs.id, { title: "Theirs" })).body;

      const res = await request(app).put(`/todo/todos/${todo.id}`).set(authHeader(userA.token)).send({ dueDate: "2026-07-15" });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: `Todo with id=${todo.id} not found.` });
      expect((await db.todo.findByPk(todo.id)).dueDate).toBeNull();
    });
  });
});

/**
 * Feature 1 — User Authentication & Session Management (router guard)
 * Spec: features/feature-1-user-auth.md
 * Also covers Feature 2 US-2.5 (unauthenticated dashboard) — features/feature-2-todo-list-management.md
 */
import { describe, it, expect, beforeEach } from "vitest";
import { createRouter, createMemoryHistory } from "vue-router";
import { routes, authGuard } from "../src/router.js";
import Utils from "../src/config/utils.js";

async function routerAt(path) {
  const router = createRouter({ history: createMemoryHistory(), routes });
  router.beforeEach(authGuard);
  await router.push(path);
  await router.isReady();
  return router;
}

beforeEach(() => {
  localStorage.clear();
});

describe("Feature 1 — User Authentication & Session Management", () => {
  describe("US-1.3 — Stay signed in across page loads", () => {
    it("Signed-in user visits login page", async () => {
      Utils.setStore("user", { userId: 1, fName: "Jane", token: "abc" });
      const router = await routerAt("/login");

      expect(router.currentRoute.value.name).toBe("home");
    });
  });

  describe("US-1.5 — Block unauthenticated access", () => {
    it("Unauthenticated user accesses a protected route", async () => {
      const router = await routerAt("/");

      expect(router.currentRoute.value.name).toBe("login");
    });
  });
});

describe("Feature 2 — Todo List Management", () => {
  describe("US-2.5 — Private lists only", () => {
    it("Unauthenticated user accesses the dashboard", async () => {
      const router = await routerAt("/");

      expect(router.currentRoute.value.name).toBe("login");
    });
  });
});

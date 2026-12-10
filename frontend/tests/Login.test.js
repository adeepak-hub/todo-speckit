/**
 * Feature 1 — User Authentication & Session Management (Login view)
 * Spec: features/feature-1-user-auth.md
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { flushPromises } from "@vue/test-utils";

vi.mock("../src/services/authServices.js", () => ({
  default: { registerUser: vi.fn(), loginUser: vi.fn(), logoutUser: vi.fn() },
}));

import authServices from "../src/services/authServices.js";
import Login from "../src/views/Login.vue";
import Utils from "../src/config/utils.js";
import { mountWithPlugins, createTestRouter } from "./testUtils.js";

async function mountLogin() {
  const router = await createTestRouter("/login");
  const { wrapper } = await mountWithPlugins(Login, { router });
  return { wrapper, router };
}

async function signIn(wrapper, username, password) {
  await wrapper.find('input[name="username"]').setValue(username);
  await wrapper.find('input[name="password"]').setValue(password);
  await wrapper.find("form").trigger("submit");
  await flushPromises();
}

describe("Feature 1 — User Authentication & Session Management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  describe("US-1.2 — Sign in", () => {
    it("User signs in with valid credentials", async () => {
      const payload = { userId: 1, username: "jdoe", email: "jane@example.com", fName: "Jane", lName: "Doe", role: "worker", token: "abc" };
      authServices.loginUser.mockResolvedValue({ data: payload });
      const { wrapper, router } = await mountLogin();

      await signIn(wrapper, "jdoe", "password123");

      expect(authServices.loginUser).toHaveBeenCalledWith({ username: "jdoe", password: "password123" });
      expect(Utils.getStore("user")).toEqual(payload);
      expect(router.currentRoute.value.name).toBe("home");
    });

    it("User signs in with invalid password", async () => {
      authServices.loginUser.mockRejectedValue({ response: { status: 401, data: { message: "Invalid username or password." } } });
      const { wrapper, router } = await mountLogin();

      await signIn(wrapper, "jdoe", "wrongpassword");

      expect(wrapper.find('[data-test="login-error"]').text()).toContain("Invalid username or password.");
      expect(router.currentRoute.value.name).toBe("login");
    });

    it("User signs in with missing username", async () => {
      const { wrapper } = await mountLogin();
      await signIn(wrapper, "", "password123");

      expect(wrapper.text()).toContain("Username is required.");
      expect(authServices.loginUser).not.toHaveBeenCalled();
    });

    it("User signs in with missing password", async () => {
      const { wrapper } = await mountLogin();
      await signIn(wrapper, "jdoe", "");

      expect(wrapper.text()).toContain("Password is required.");
      expect(authServices.loginUser).not.toHaveBeenCalled();
    });
  });
});

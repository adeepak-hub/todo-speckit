/**
 * Feature 1 — User Authentication & Session Management (Register view)
 * Spec: features/feature-1-user-auth.md
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { flushPromises } from "@vue/test-utils";

vi.mock("../src/services/authServices.js", () => ({
  default: { registerUser: vi.fn(), loginUser: vi.fn(), logoutUser: vi.fn() },
}));

import authServices from "../src/services/authServices.js";
import Register from "../src/views/Register.vue";
import Utils from "../src/config/utils.js";
import { mountWithPlugins, createTestRouter } from "./testUtils.js";

const validForm = {
  fName: "Jane",
  lName: "Doe",
  email: "jane@example.com",
  username: "jdoe",
  password: "password123",
  confirmPassword: "password123",
};

async function mountRegister() {
  const router = await createTestRouter("/register");
  const { wrapper } = await mountWithPlugins(Register, { router });
  return { wrapper, router };
}

async function fillAndSubmit(wrapper, values) {
  for (const [name, value] of Object.entries(values)) {
    await wrapper.find(`input[name="${name}"]`).setValue(value);
  }
  await wrapper.find("form").trigger("submit");
  await flushPromises();
}

describe("Feature 1 — User Authentication & Session Management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  describe("US-1.1 — Registration", () => {
    it("User registers with valid information", async () => {
      const payload = { userId: 1, username: "jdoe", email: "jane@example.com", fName: "Jane", lName: "Doe", role: "worker", token: "abc" };
      authServices.registerUser.mockResolvedValue({ data: payload });
      const { wrapper, router } = await mountRegister();

      await fillAndSubmit(wrapper, validForm);

      expect(authServices.registerUser).toHaveBeenCalledWith({
        fName: "Jane",
        lName: "Doe",
        email: "jane@example.com",
        username: "jdoe",
        password: "password123",
      });
      expect(Utils.getStore("user")).toEqual(payload);
      expect(router.currentRoute.value.name).toBe("home");
    });

    it("User submits registration with missing email", async () => {
      const { wrapper } = await mountRegister();
      await fillAndSubmit(wrapper, { ...validForm, email: "" });

      expect(wrapper.text()).toContain("Email is required.");
      expect(authServices.registerUser).not.toHaveBeenCalled();
    });

    it("User submits registration with invalid email format", async () => {
      const { wrapper } = await mountRegister();
      await fillAndSubmit(wrapper, { ...validForm, email: "notanemail" });

      expect(wrapper.text()).toContain("Enter a valid email address.");
      expect(authServices.registerUser).not.toHaveBeenCalled();
    });

    it("User submits registration with missing username", async () => {
      const { wrapper } = await mountRegister();
      await fillAndSubmit(wrapper, { ...validForm, username: "" });

      expect(wrapper.text()).toContain("Username is required.");
      expect(authServices.registerUser).not.toHaveBeenCalled();
    });

    it("User submits registration with password too short", async () => {
      const { wrapper } = await mountRegister();
      await fillAndSubmit(wrapper, { ...validForm, password: "short", confirmPassword: "short" });

      expect(wrapper.text()).toContain("Password must be at least 8 characters.");
      expect(authServices.registerUser).not.toHaveBeenCalled();
    });

    it("User submits registration with mismatched passwords", async () => {
      const { wrapper } = await mountRegister();
      await fillAndSubmit(wrapper, { ...validForm, confirmPassword: "different123" });

      expect(wrapper.text()).toContain("Passwords do not match.");
      expect(authServices.registerUser).not.toHaveBeenCalled();
    });

    it("User registers with a duplicate username", async () => {
      authServices.registerUser.mockRejectedValue({ response: { status: 400, data: { message: "Username is already taken." } } });
      const { wrapper } = await mountRegister();
      await fillAndSubmit(wrapper, validForm);

      expect(wrapper.find('[data-test="register-error"]').text()).toContain("Username is already taken.");
    });

    it("User registers with a duplicate email", async () => {
      authServices.registerUser.mockRejectedValue({ response: { status: 400, data: { message: "Email is already registered." } } });
      const { wrapper } = await mountRegister();
      await fillAndSubmit(wrapper, validForm);

      expect(wrapper.find('[data-test="register-error"]').text()).toContain("Email is already registered.");
    });
  });
});

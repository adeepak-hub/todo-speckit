/**
 * Feature 4 — User Profile Management (MenuBar profile dropdown + Edit Profile dialog)
 * Spec: features/feature-4-user-profile-management.md
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { h } from "vue";
import { flushPromises } from "@vue/test-utils";
import { VApp } from "vuetify/components";

vi.mock("../src/services/authServices.js", () => ({
  default: { registerUser: vi.fn(), loginUser: vi.fn(), logoutUser: vi.fn() },
}));
vi.mock("../src/services/userServices.js", () => ({
  default: { getUser: vi.fn(), updateUser: vi.fn() },
}));

import authServices from "../src/services/authServices.js";
import userServices from "../src/services/userServices.js";
import MenuBar from "../src/components/MenuBar.vue";
import Utils from "../src/config/utils.js";
import { mountWithPlugins, createTestRouter } from "./testUtils.js";
import { dialogStub, menuStub } from "./stubs.js";

const sessionUser = {
  userId: 42,
  username: "jdoe",
  email: "jane@example.com",
  fName: "Jane",
  lName: "Doe",
  role: "worker",
  token: "abc",
};
const profile = { id: 42, fName: "Jane", lName: "Doe", email: "jane@example.com", username: "jdoe", role: "worker" };

async function mountMenuBar() {
  const router = await createTestRouter("/");
  const Host = { render: () => h(VApp, null, { default: () => h(MenuBar) }) };
  const { wrapper } = await mountWithPlugins(Host, {
    router,
    global: { stubs: { VMenu: menuStub, VDialog: dialogStub } },
  });
  return { wrapper, router };
}

async function openMenu(wrapper) {
  await wrapper.find('[data-test="profile-menu-btn"]').trigger("click");
  await flushPromises();
}

async function openEditProfile(wrapper) {
  await openMenu(wrapper);
  await wrapper.find('[data-test="edit-profile-btn"]').trigger("click");
  await flushPromises();
}

async function setField(wrapper, name, value) {
  await wrapper.find(`input[name="${name}"]`).setValue(value);
}

async function save(wrapper) {
  await wrapper.find('[data-test="edit-profile-form"]').trigger("submit");
  await flushPromises();
}

describe("Feature 4 — User Profile Management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    Utils.setStore("user", sessionUser);
    userServices.getUser.mockResolvedValue({ data: profile });
  });

  describe("US-4.1 — View profile from the menu bar", () => {
    it("User opens the profile dropdown from the menu bar", async () => {
      const { wrapper } = await mountMenuBar();
      await openMenu(wrapper);

      const menu = wrapper.find('[data-test="profile-menu"]');
      expect(menu.exists()).toBe(true);
      expect(menu.text()).toContain("Jane Doe");
      expect(menu.find('[data-test="profile-username"]').text()).toBe("jdoe");
      expect(menu.find('[data-test="profile-email"]').text()).toBe("jane@example.com");
      expect(menu.find('[data-test="edit-profile-btn"]').text()).toBe("Edit Profile");
      expect(menu.find('[data-test="logout-item"]').text()).toContain("Log out");
    });
  });

  describe("US-4.2 — Edit profile", () => {
    it("User opens the edit profile dialog", async () => {
      const { wrapper } = await mountMenuBar();
      await openEditProfile(wrapper);

      expect(wrapper.find('[data-test="edit-profile-dialog"]').exists()).toBe(true);
      expect(wrapper.find('input[name="profileFName"]').element.value).toBe("Jane");
      expect(wrapper.find('input[name="profileLName"]').element.value).toBe("Doe");
      expect(wrapper.find('input[name="profileEmail"]').element.value).toBe("jane@example.com");
      expect(wrapper.find('input[name="profileUsername"]').element.value).toBe("jdoe");
      expect(userServices.getUser).toHaveBeenCalledWith(42);
    });

    it("User cancels the edit profile dialog", async () => {
      const { wrapper } = await mountMenuBar();
      await openEditProfile(wrapper);

      await setField(wrapper, "profileFName", "Changed");
      await wrapper.find('[data-test="cancel-edit-profile"]').trigger("click");
      await flushPromises();

      expect(wrapper.find('[data-test="edit-profile-dialog"]').exists()).toBe(false);
      expect(userServices.updateUser).not.toHaveBeenCalled();
      expect(Utils.getStore("user")).toEqual(sessionUser);
    });

    it("User saves profile changes", async () => {
      const updated = { ...profile, fName: "Janet", email: "janet@example.com", username: "janet" };
      userServices.updateUser.mockResolvedValue({ data: updated });
      const { wrapper } = await mountMenuBar();
      await openEditProfile(wrapper);

      await setField(wrapper, "profileFName", "Janet");
      await setField(wrapper, "profileEmail", "janet@example.com");
      await setField(wrapper, "profileUsername", "janet");
      await save(wrapper);

      expect(userServices.updateUser).toHaveBeenCalledWith(42, {
        fName: "Janet",
        lName: "Doe",
        email: "janet@example.com",
        username: "janet",
      });
      expect(wrapper.find('[data-test="edit-profile-dialog"]').exists()).toBe(false);
      expect(Utils.getStore("user")).toEqual({ ...sessionUser, fName: "Janet", email: "janet@example.com", username: "janet" });

      await openMenu(wrapper);
      const menu = wrapper.find('[data-test="profile-menu"]');
      expect(menu.text()).toContain("Janet Doe");
      expect(menu.find('[data-test="profile-username"]').text()).toBe("janet");
      expect(menu.find('[data-test="profile-email"]').text()).toBe("janet@example.com");
    });

    it("User saves profile with invalid email format", async () => {
      const { wrapper } = await mountMenuBar();
      await openEditProfile(wrapper);

      await setField(wrapper, "profileEmail", "notanemail");
      await save(wrapper);

      expect(wrapper.text()).toContain("Enter a valid email address.");
      expect(userServices.updateUser).not.toHaveBeenCalled();
    });

    it("User saves profile with mismatched passwords", async () => {
      const { wrapper } = await mountMenuBar();
      await openEditProfile(wrapper);

      await setField(wrapper, "profilePassword", "newpassword123");
      await setField(wrapper, "profileConfirmPassword", "different123");
      await save(wrapper);

      expect(wrapper.text()).toContain("Passwords do not match.");
      expect(userServices.updateUser).not.toHaveBeenCalled();
    });

    it("User saves profile with a password that is too short", async () => {
      const { wrapper } = await mountMenuBar();
      await openEditProfile(wrapper);

      await setField(wrapper, "profilePassword", "short");
      await setField(wrapper, "profileConfirmPassword", "short");
      await save(wrapper);

      expect(wrapper.text()).toContain("Password must be at least 8 characters.");
      expect(userServices.updateUser).not.toHaveBeenCalled();
    });

    it("Profile update API returns an error", async () => {
      userServices.updateUser.mockRejectedValue({ response: { status: 400, data: { message: "Email is already registered." } } });
      const { wrapper } = await mountMenuBar();
      await openEditProfile(wrapper);

      await save(wrapper);

      expect(wrapper.find('[data-test="edit-profile-error"]').text()).toContain("Email is already registered.");
      expect(wrapper.find('[data-test="edit-profile-dialog"]').exists()).toBe(true);
    });
  });

  describe("US-4.3 — Log out from profile", () => {
    it("User logs out from the profile dropdown", async () => {
      authServices.logoutUser.mockResolvedValue({ data: { message: "Signed out." } });
      const { wrapper, router } = await mountMenuBar();
      await openMenu(wrapper);

      await wrapper.find('[data-test="logout-item"]').trigger("click");
      await flushPromises();

      expect(authServices.logoutUser).toHaveBeenCalled();
      expect(Utils.getStore("user")).toBeNull();
      expect(router.currentRoute.value.name).toBe("login");
    });
  });

  describe("US-4.4 — Single logout entry point", () => {
    it("Menu bar does not show Sign out", async () => {
      const { wrapper } = await mountMenuBar();

      expect(wrapper.text()).not.toContain("Sign out");
      expect(wrapper.findAll("button").some((b) => b.text().includes("Sign out"))).toBe(false);
    });
  });
});

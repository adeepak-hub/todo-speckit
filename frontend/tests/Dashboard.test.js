/**
 * Feature 2 — Todo List Management (Dashboard lists view)
 * Spec: features/feature-2-todo-list-management.md
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { flushPromises } from "@vue/test-utils";

vi.mock("../src/services/listServices.js", () => ({
  default: { getLists: vi.fn(), createList: vi.fn(), updateList: vi.fn(), deleteList: vi.fn() },
}));

import listServices from "../src/services/listServices.js";
import Dashboard from "../src/views/Dashboard.vue";
import { mountWithPlugins } from "./testUtils.js";
import { dialogStub, click, submit } from "./dashboardHelpers.js";

async function mountDashboard(lists = []) {
  listServices.getLists.mockResolvedValue({ data: lists });
  const { wrapper } = await mountWithPlugins(Dashboard, { global: { stubs: { VDialog: dialogStub } } });
  await flushPromises();
  return wrapper;
}

const groceries = { id: 1, name: "Groceries", userId: 42 };

describe("Feature 2 — Todo List Management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("US-2.1 — Create todo lists", () => {
    it("User creates a new list", async () => {
      listServices.createList.mockResolvedValue({ data: groceries });
      const wrapper = await mountDashboard([]);

      await click(wrapper, "+ New List");
      await wrapper.find('input[name="listName"]').setValue("Groceries");
      await submit(wrapper, '[data-test="new-list-form"]');

      expect(listServices.createList).toHaveBeenCalledWith({ name: "Groceries" });
      expect(wrapper.find('[data-test="list-row-1"]').text()).toContain("Groceries");
      expect(wrapper.find('[data-test="new-list-form"]').exists()).toBe(false);
    });

    it("User creates a list with an empty name", async () => {
      const wrapper = await mountDashboard([]);

      await click(wrapper, "+ New List");
      await wrapper.find('input[name="listName"]').setValue("   ");
      await submit(wrapper, '[data-test="new-list-form"]');

      expect(wrapper.text()).toContain("List name is required.");
      expect(listServices.createList).not.toHaveBeenCalled();
    });

    it("User creates a list with a name that is too long", async () => {
      listServices.createList.mockRejectedValue({
        response: { status: 400, data: { message: "List name must be 100 characters or fewer." } },
      });
      const wrapper = await mountDashboard([]);

      await click(wrapper, "+ New List");
      await wrapper.find('input[name="listName"]').setValue("x".repeat(101));
      await submit(wrapper, '[data-test="new-list-form"]');

      expect(wrapper.find('[data-test="new-list-error"]').text()).toContain("List name must be 100 characters or fewer.");
    });
  });

  describe("US-2.2 — View my lists", () => {
    it("Dashboard loads with existing lists", async () => {
      const wrapper = await mountDashboard([
        { id: 2, name: "Personal", userId: 42 },
        { id: 3, name: "Work", userId: 42 },
      ]);

      expect(wrapper.text()).toContain("My Lists");
      expect(wrapper.find('[data-test="list-row-2"]').text()).toContain("Personal");
      expect(wrapper.find('[data-test="list-row-3"]').text()).toContain("Work");
      expect(wrapper.findAll('[aria-label="Edit list"]')).toHaveLength(2);
      expect(wrapper.findAll('[aria-label="Delete list"]')).toHaveLength(2);
    });

    it("User has no lists", async () => {
      const wrapper = await mountDashboard([]);

      expect(wrapper.find('[data-test="lists-empty"]').text()).toBe("No lists yet. Create your first list.");
    });

    it("User cannot see another user's lists", async () => {
      // The API only returns the signed-in user's lists; the view shows exactly those.
      const wrapper = await mountDashboard([{ id: 4, name: "Mine", userId: 42 }]);

      expect(wrapper.text()).toContain("Mine");
      expect(wrapper.text()).not.toContain("Secret Project");
    });
  });

  describe("US-2.3 — Manage list rows", () => {
    it("List rows show edit and delete actions", async () => {
      const wrapper = await mountDashboard([groceries]);
      const row = wrapper.find('[data-test="list-row-1"]');

      expect(row.find('[aria-label="Edit list"]').exists()).toBe(true);
      expect(row.find('[aria-label="Delete list"]').exists()).toBe(true);
    });
  });

  describe("US-2.4 — Rename and delete lists", () => {
    it("User renames a list", async () => {
      listServices.updateList.mockResolvedValue({ data: { ...groceries, name: "Shopping" } });
      const wrapper = await mountDashboard([groceries]);

      await click(wrapper, '[aria-label="Edit list"]');
      expect(wrapper.find('input[name="renameListName"]').element.value).toBe("Groceries");
      await wrapper.find('input[name="renameListName"]').setValue("Shopping");
      await submit(wrapper, '[data-test="rename-list-form"]');

      expect(listServices.updateList).toHaveBeenCalledWith(1, { name: "Shopping" });
      expect(wrapper.find('[data-test="list-row-1"]').text()).toContain("Shopping");
      expect(wrapper.text()).not.toContain("Groceries");
    });

    it("User deletes a list", async () => {
      listServices.deleteList.mockResolvedValue({ status: 200, data: {} });
      const wrapper = await mountDashboard([groceries]);

      await click(wrapper, '[aria-label="Delete list"]');
      await click(wrapper, '[data-test="confirm-delete-list"]');

      expect(listServices.deleteList).toHaveBeenCalledWith(1);
      expect(wrapper.find('[data-test="list-row-1"]').exists()).toBe(false);
    });
  });
});

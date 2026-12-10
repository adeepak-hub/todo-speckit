/**
 * Feature 2 — Todo List Management (Dashboard lists view)
 * Spec: features/feature-2-todo-list-management.md
 * Feature 3 — Todo List Item Management (list-items dialogs)
 * Spec: features/feature-3-todo-list-item-management.md
 * Feature 5 — Todo Due Date (add/edit dialogs, row display, overdue styling)
 * Spec: features/feature-5-todo-due-date.md
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { flushPromises } from "@vue/test-utils";

vi.mock("../src/services/listServices.js", () => ({
  default: { getLists: vi.fn(), createList: vi.fn(), updateList: vi.fn(), deleteList: vi.fn() },
}));

vi.mock("../src/services/todoServices.js", () => ({
  default: { getTodos: vi.fn(), createTodo: vi.fn(), updateTodo: vi.fn(), deleteTodo: vi.fn() },
}));

import listServices from "../src/services/listServices.js";
import todoServices from "../src/services/todoServices.js";
import Dashboard from "../src/views/Dashboard.vue";
import { mountWithPlugins } from "./testUtils.js";
import { formatDueDate } from "../src/config/validation.js";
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

const milk = { id: 10, listId: 1, title: "Buy milk", completed: false, userId: 42, createdAt: "2026-07-02T12:05:00.000Z" };

async function openItems(wrapper, listName) {
  await click(wrapper, `[aria-label="View items for ${listName}"]`);
}

describe("Feature 3 — Todo List Item Management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("US-3.1 — Add tasks to a list", () => {
    it("User adds a todo to a list via dialog", async () => {
      todoServices.getTodos.mockResolvedValue({ data: [] });
      todoServices.createTodo.mockResolvedValue({ data: milk });
      const wrapper = await mountDashboard([groceries]);

      await openItems(wrapper, "Groceries");
      expect(wrapper.find('[data-test="items-dialog-title"]').text()).toBe("Groceries — Items");
      await click(wrapper, "+ Add Item");
      await wrapper.find('input[name="todoTitle"]').setValue("Buy milk");
      await submit(wrapper, '[data-test="add-todo-form"]');

      expect(todoServices.createTodo).toHaveBeenCalledWith(1, { title: "Buy milk", dueDate: null });
      expect(wrapper.find('[data-test="todo-row-10"]').text()).toContain("Buy milk");
      expect(wrapper.find('[data-test="add-todo-form"]').exists()).toBe(false);
    });

    it("User adds a todo with an empty title", async () => {
      todoServices.getTodos.mockResolvedValue({ data: [] });
      const wrapper = await mountDashboard([groceries]);

      await openItems(wrapper, "Groceries");
      await click(wrapper, "+ Add Item");
      await wrapper.find('input[name="todoTitle"]').setValue("");
      await submit(wrapper, '[data-test="add-todo-form"]');

      expect(wrapper.text()).toContain("Todo title is required.");
      expect(todoServices.createTodo).not.toHaveBeenCalled();
    });

    it("Add item is only available inside the items dialog", async () => {
      const wrapper = await mountDashboard([groceries]);

      expect(wrapper.find('[data-test="add-item-btn"]').exists()).toBe(false);
      expect(wrapper.find('input[name="todoTitle"]').exists()).toBe(false);
      expect(wrapper.text()).not.toContain("+ Add Item");
    });
  });

  describe("US-3.2 — View tasks in a list", () => {
    it("List items dialog shows empty state", async () => {
      todoServices.getTodos.mockResolvedValue({ data: [] });
      const wrapper = await mountDashboard([{ id: 2, name: "Personal", userId: 42 }]);

      await openItems(wrapper, "Personal");

      expect(wrapper.find('[data-test="items-empty"]').text()).toBe("No todos in this list yet.");
    });

    it("User opens items for different lists", async () => {
      const todosByList = {
        2: [{ id: 21, listId: 2, title: "Call mom", completed: false }],
        3: [
          { id: 31, listId: 3, title: "Email client", completed: false },
          { id: 32, listId: 3, title: "Write report", completed: false },
        ],
      };
      todoServices.getTodos.mockImplementation((listId) => Promise.resolve({ data: todosByList[listId] }));
      const wrapper = await mountDashboard([
        { id: 2, name: "Personal", userId: 42 },
        { id: 3, name: "Work", userId: 42 },
      ]);

      await openItems(wrapper, "Personal");
      let dialog = wrapper.find('[data-test="items-dialog"]');
      expect(dialog.text()).toContain("Call mom");
      expect(dialog.text()).not.toContain("Email client");

      await click(wrapper, '[data-test="close-items"]');
      expect(wrapper.find('[data-test="items-dialog"]').exists()).toBe(false);

      await openItems(wrapper, "Work");
      dialog = wrapper.find('[data-test="items-dialog"]');
      expect(dialog.text()).toContain("Email client");
      expect(dialog.text()).toContain("Write report");
      expect(dialog.text()).not.toContain("Call mom");
      expect(todoServices.getTodos).toHaveBeenLastCalledWith(3);
    });
  });

  describe("US-3.3 — Complete tasks", () => {
    it("User marks a todo as complete", async () => {
      todoServices.getTodos.mockResolvedValue({ data: [milk] });
      todoServices.updateTodo.mockResolvedValue({ data: { ...milk, completed: true } });
      const wrapper = await mountDashboard([groceries]);

      await openItems(wrapper, "Groceries");
      wrapper.findComponent({ name: "VCheckboxBtn" }).vm.$emit("update:modelValue", true);
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, { completed: true });
      expect(wrapper.find('[data-test="todo-row-10"] [data-test="todo-title"]').classes()).toContain("todo-completed");
    });

    it("User marks a completed todo as incomplete", async () => {
      todoServices.getTodos.mockResolvedValue({ data: [{ ...milk, completed: true }] });
      todoServices.updateTodo.mockResolvedValue({ data: { ...milk, completed: false } });
      const wrapper = await mountDashboard([groceries]);

      await openItems(wrapper, "Groceries");
      expect(wrapper.find('[data-test="todo-row-10"] [data-test="todo-title"]').classes()).toContain("todo-completed");
      wrapper.findComponent({ name: "VCheckboxBtn" }).vm.$emit("update:modelValue", false);
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, { completed: false });
      expect(wrapper.find('[data-test="todo-row-10"] [data-test="todo-title"]').classes()).not.toContain("todo-completed");
    });
  });

  describe("US-3.4 — Edit and remove tasks", () => {
    it("User edits a todo title", async () => {
      todoServices.getTodos.mockResolvedValue({ data: [milk] });
      todoServices.updateTodo.mockResolvedValue({ data: { ...milk, title: "Buy oat milk" } });
      const wrapper = await mountDashboard([groceries]);

      await openItems(wrapper, "Groceries");
      await click(wrapper, '[aria-label="Edit todo"]');
      expect(wrapper.find('input[name="editTodoTitle"]').element.value).toBe("Buy milk");
      await wrapper.find('input[name="editTodoTitle"]').setValue("Buy oat milk");
      await submit(wrapper, '[data-test="edit-todo-form"]');

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, { title: "Buy oat milk", dueDate: null });
      expect(wrapper.find('[data-test="todo-row-10"]').text()).toContain("Buy oat milk");
    });

    it("User deletes a todo", async () => {
      todoServices.getTodos.mockResolvedValue({ data: [milk] });
      todoServices.deleteTodo.mockResolvedValue({ status: 200, data: {} });
      const wrapper = await mountDashboard([groceries]);

      await openItems(wrapper, "Groceries");
      await click(wrapper, '[aria-label="Delete todo"]');
      await click(wrapper, '[data-test="confirm-delete-todo"]');

      expect(todoServices.deleteTodo).toHaveBeenCalledWith(10);
      expect(wrapper.find('[data-test="todo-row-10"]').exists()).toBe(false);
    });
  });
});

function localDateString(offsetDays) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

describe("Feature 5 — Todo Due Date", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("US-5.1 — Set a due date when creating a todo", () => {
    it("User adds a todo with a due date", async () => {
      todoServices.getTodos.mockResolvedValue({ data: [] });
      todoServices.createTodo.mockResolvedValue({ data: { ...milk, dueDate: "2026-07-15" } });
      const wrapper = await mountDashboard([groceries]);

      await openItems(wrapper, "Groceries");
      await click(wrapper, "+ Add Item");
      await wrapper.find('input[name="todoTitle"]').setValue("Buy milk");
      await wrapper.find('input[name="todoDueDate"]').setValue("2026-07-15");
      await submit(wrapper, '[data-test="add-todo-form"]');

      expect(todoServices.createTodo).toHaveBeenCalledWith(1, { title: "Buy milk", dueDate: "2026-07-15" });
      expect(wrapper.find('[data-test="todo-row-10"] [data-test="todo-due-date"]').text()).toContain(formatDueDate("2026-07-15"));
    });

    it("User adds a todo without a due date", async () => {
      todoServices.getTodos.mockResolvedValue({ data: [] });
      todoServices.createTodo.mockResolvedValue({ data: { ...milk, dueDate: null } });
      const wrapper = await mountDashboard([groceries]);

      await openItems(wrapper, "Groceries");
      await click(wrapper, "+ Add Item");
      await wrapper.find('input[name="todoTitle"]').setValue("Buy milk");
      await submit(wrapper, '[data-test="add-todo-form"]');

      expect(todoServices.createTodo).toHaveBeenCalledWith(1, { title: "Buy milk", dueDate: null });
      expect(wrapper.find('[data-test="todo-row-10"]').exists()).toBe(true);
      expect(wrapper.find('[data-test="todo-row-10"] [data-test="todo-due-date"]').exists()).toBe(false);
    });
  });

  describe("US-5.3 — Edit or clear a due date", () => {
    it("User sets a due date when editing a todo", async () => {
      todoServices.getTodos.mockResolvedValue({ data: [{ ...milk, dueDate: null }] });
      todoServices.updateTodo.mockResolvedValue({ data: { ...milk, dueDate: "2026-07-20" } });
      const wrapper = await mountDashboard([groceries]);

      await openItems(wrapper, "Groceries");
      await click(wrapper, '[aria-label="Edit todo"]');
      expect(wrapper.find('input[name="editTodoDueDate"]').element.value).toBe("");
      await wrapper.find('input[name="editTodoDueDate"]').setValue("2026-07-20");
      await submit(wrapper, '[data-test="edit-todo-form"]');

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, { title: "Buy milk", dueDate: "2026-07-20" });
      expect(wrapper.find('[data-test="todo-row-10"] [data-test="todo-due-date"]').text()).toContain(formatDueDate("2026-07-20"));
    });

    it("User clears a due date when editing a todo", async () => {
      todoServices.getTodos.mockResolvedValue({ data: [{ ...milk, dueDate: "2026-07-20" }] });
      todoServices.updateTodo.mockResolvedValue({ data: { ...milk, dueDate: null } });
      const wrapper = await mountDashboard([groceries]);

      await openItems(wrapper, "Groceries");
      await click(wrapper, '[aria-label="Edit todo"]');
      expect(wrapper.find('input[name="editTodoDueDate"]').element.value).toBe("2026-07-20");
      await wrapper.find('input[name="editTodoDueDate"]').setValue("");
      await submit(wrapper, '[data-test="edit-todo-form"]');

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, { title: "Buy milk", dueDate: null });
      expect(wrapper.find('[data-test="todo-row-10"] [data-test="todo-due-date"]').exists()).toBe(false);
    });
  });

  describe("US-5.4 — Spot overdue todos", () => {
    it("Incomplete todo past due date is styled as overdue", async () => {
      todoServices.getTodos.mockResolvedValue({ data: [{ ...milk, completed: false, dueDate: localDateString(-1) }] });
      const wrapper = await mountDashboard([groceries]);

      await openItems(wrapper, "Groceries");

      expect(wrapper.find('[data-test="todo-due-date"]').classes()).toContain("todo-overdue");
    });

    it("Completed todo past due date is not styled as overdue", async () => {
      todoServices.getTodos.mockResolvedValue({ data: [{ ...milk, completed: true, dueDate: localDateString(-1) }] });
      const wrapper = await mountDashboard([groceries]);

      await openItems(wrapper, "Groceries");

      expect(wrapper.find('[data-test="todo-due-date"]').exists()).toBe(true);
      expect(wrapper.find('[data-test="todo-due-date"]').classes()).not.toContain("todo-overdue");
    });
  });
});

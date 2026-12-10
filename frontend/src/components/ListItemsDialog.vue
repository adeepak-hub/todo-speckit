<script setup>
import { ref, watch } from "vue";
import todoServices from "../services/todoServices.js";
import { formatDueDate, isTodoOverdue, optionalDueDateRules, toDateInputValue } from "../config/validation.js";

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  list: { type: Object, default: null },
});
const emit = defineEmits(["update:modelValue"]);

const todos = ref([]);
const loading = ref(false);
const errorMessage = ref("");

const titleRules = [(value) => !!value?.trim() || "Todo title is required."];
const apiMessage = (err, fallback) => err?.response?.data?.message || fallback;

// Incomplete first, then oldest first (matches the API order).
function sortTodos() {
  todos.value.sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    const byDate = new Date(a.createdAt ?? 0) - new Date(b.createdAt ?? 0);
    return byDate || a.id - b.id;
  });
}

function replaceTodo(updated) {
  todos.value = todos.value.map((todo) => (todo.id === updated.id ? updated : todo));
  sortTodos();
}

async function loadTodos() {
  todos.value = [];
  errorMessage.value = "";
  loading.value = true;
  try {
    const res = await todoServices.getTodos(props.list.id);
    todos.value = res.data;
  } catch (err) {
    errorMessage.value = apiMessage(err, "Could not load todos.");
  } finally {
    loading.value = false;
  }
}

watch(
  () => [props.modelValue, props.list?.id],
  ([open, listId]) => {
    if (open && listId) {
      loadTodos();
    }
  },
  { immediate: true }
);

function close() {
  emit("update:modelValue", false);
}

async function toggleCompleted(todo, value) {
  errorMessage.value = "";
  try {
    const res = await todoServices.updateTodo(todo.id, { completed: !!value });
    replaceTodo(res.data);
  } catch (err) {
    errorMessage.value = apiMessage(err, "Could not update the todo.");
  }
}

// Add item
const addDialog = ref(false);
const addForm = ref(null);
const addTitle = ref("");
const addDueDate = ref("");
const addError = ref("");
const adding = ref(false);

function openAdd() {
  addTitle.value = "";
  addDueDate.value = "";
  addError.value = "";
  addDialog.value = true;
}

async function addTodo() {
  addError.value = "";
  const { valid } = await addForm.value.validate();
  if (!valid) {
    return;
  }

  adding.value = true;
  try {
    const res = await todoServices.createTodo(props.list.id, {
      title: addTitle.value.trim(),
      dueDate: addDueDate.value || null,
    });
    todos.value.push(res.data);
    sortTodos();
    addDialog.value = false;
  } catch (err) {
    addError.value = apiMessage(err, "Could not add the todo.");
  } finally {
    adding.value = false;
  }
}

// Edit item
const editDialog = ref(false);
const editForm = ref(null);
const editTitle = ref("");
const editDueDate = ref("");
const editError = ref("");
const saving = ref(false);
const todoToEdit = ref(null);

function openEdit(todo) {
  todoToEdit.value = todo;
  editTitle.value = todo.title;
  editDueDate.value = toDateInputValue(todo.dueDate);
  editError.value = "";
  editDialog.value = true;
}

async function saveTodo() {
  editError.value = "";
  const { valid } = await editForm.value.validate();
  if (!valid) {
    return;
  }

  saving.value = true;
  try {
    const res = await todoServices.updateTodo(todoToEdit.value.id, {
      title: editTitle.value.trim(),
      dueDate: editDueDate.value || null,
    });
    replaceTodo(res.data);
    editDialog.value = false;
  } catch (err) {
    editError.value = apiMessage(err, "Could not save the todo.");
  } finally {
    saving.value = false;
  }
}

// Delete item
const deleteDialog = ref(false);
const deleteError = ref("");
const deleting = ref(false);
const todoToDelete = ref(null);

function openDelete(todo) {
  todoToDelete.value = todo;
  deleteError.value = "";
  deleteDialog.value = true;
}

async function deleteTodo() {
  deleting.value = true;
  deleteError.value = "";
  try {
    await todoServices.deleteTodo(todoToDelete.value.id);
    todos.value = todos.value.filter((todo) => todo.id !== todoToDelete.value.id);
    deleteDialog.value = false;
  } catch (err) {
    deleteError.value = apiMessage(err, "Could not delete the todo.");
  } finally {
    deleting.value = false;
  }
}
</script>

<template>
  <v-dialog :model-value="modelValue" max-width="640" scrollable @update:model-value="emit('update:modelValue', $event)">
    <v-card data-test="items-dialog">
      <v-card-title class="d-flex align-center ga-2">
        <span data-test="items-dialog-title">{{ list?.name }} — Items</span>
        <v-spacer />
        <v-btn color="primary" class="oc-cta" data-test="add-item-btn" @click="openAdd">+ Add Item</v-btn>
      </v-card-title>

      <v-card-text>
        <v-alert v-if="errorMessage" type="error" class="mb-3" data-test="items-error">{{ errorMessage }}</v-alert>

        <v-progress-linear v-if="loading" indeterminate color="primary" data-test="items-loading" />

        <p v-else-if="todos.length === 0 && !errorMessage" class="text-body-1 py-4 text-center" data-test="items-empty">
          No todos in this list yet.
        </p>

        <v-list v-else-if="todos.length > 0" lines="one">
          <v-list-item v-for="todo in todos" :key="todo.id" :data-test="`todo-row-${todo.id}`">
            <template #prepend>
              <v-checkbox
                :model-value="todo.completed"
                :aria-label="`Mark ${todo.title} complete`"
                density="compact"
                hide-details
                @update:model-value="toggleCompleted(todo, $event)"
              />
            </template>
            <v-list-item-title :class="{ 'todo-completed': todo.completed }" data-test="todo-title">{{ todo.title }}</v-list-item-title>
            <v-list-item-subtitle
              v-if="todo.dueDate"
              data-test="todo-due-date"
              :class="{ 'todo-overdue text-error font-weight-medium': isTodoOverdue(todo) }"
            >
              Due {{ formatDueDate(todo.dueDate) }}
            </v-list-item-subtitle>
            <template #append>
              <v-btn icon="mdi-pencil" size="small" variant="text" aria-label="Edit todo" @click="openEdit(todo)" />
              <v-btn icon="mdi-delete" size="small" variant="text" color="error" aria-label="Delete todo" @click="openDelete(todo)" />
            </template>
          </v-list-item>
        </v-list>
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" data-test="close-items" @click="close">Close</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <!-- Add item -->
  <v-dialog v-model="addDialog" max-width="420">
    <v-card>
      <v-card-title>Add item</v-card-title>
      <v-form ref="addForm" data-test="add-todo-form" @submit.prevent="addTodo">
        <v-card-text>
          <v-alert v-if="addError" type="error" class="mb-3" data-test="add-todo-error">{{ addError }}</v-alert>
          <v-text-field v-model="addTitle" name="todoTitle" label="Todo title" :rules="titleRules" autofocus />
          <v-text-field v-model="addDueDate" name="todoDueDate" label="Due date (optional)" type="date" :rules="optionalDueDateRules" />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="addDialog = false">Cancel</v-btn>
          <v-btn type="submit" color="primary" class="oc-cta" :loading="adding">Add</v-btn>
        </v-card-actions>
      </v-form>
    </v-card>
  </v-dialog>

  <!-- Edit item -->
  <v-dialog v-model="editDialog" max-width="420">
    <v-card>
      <v-card-title>Edit item</v-card-title>
      <v-form ref="editForm" data-test="edit-todo-form" @submit.prevent="saveTodo">
        <v-card-text>
          <v-alert v-if="editError" type="error" class="mb-3" data-test="edit-todo-error">{{ editError }}</v-alert>
          <v-text-field v-model="editTitle" name="editTodoTitle" label="Todo title" :rules="titleRules" autofocus />
          <v-text-field
            v-model="editDueDate"
            name="editTodoDueDate"
            label="Due date (optional)"
            type="date"
            clearable
            :rules="optionalDueDateRules"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="editDialog = false">Cancel</v-btn>
          <v-btn type="submit" color="primary" :loading="saving">Save</v-btn>
        </v-card-actions>
      </v-form>
    </v-card>
  </v-dialog>

  <!-- Delete item -->
  <v-dialog v-model="deleteDialog" max-width="420">
    <v-card>
      <v-card-title>Delete item?</v-card-title>
      <v-card-text>
        <v-alert v-if="deleteError" type="error" class="mb-3" data-test="delete-todo-error">{{ deleteError }}</v-alert>
        Delete <strong>{{ todoToDelete?.title }}</strong>?
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="deleteDialog = false">Cancel</v-btn>
        <v-btn color="error" data-test="confirm-delete-todo" :loading="deleting" @click="deleteTodo">Delete</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.todo-completed {
  text-decoration: line-through;
  opacity: 0.6;
}
</style>

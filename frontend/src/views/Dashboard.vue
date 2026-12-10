<script setup>
import { onMounted, ref } from "vue";
import listServices from "../services/listServices.js";
import ListItemsDialog from "../components/ListItemsDialog.vue";

const lists = ref([]);
const loading = ref(false);
const errorMessage = ref("");

const nameRules = [(value) => !!value?.trim() || "List name is required."];
const apiMessage = (err, fallback) => err?.response?.data?.message || fallback;
const sortLists = () => lists.value.sort((a, b) => a.name.localeCompare(b.name));

// New list dialog
const newListDialog = ref(false);
const newListForm = ref(null);
const newListName = ref("");
const newListError = ref("");
const creating = ref(false);

// Rename dialog
const renameDialog = ref(false);
const renameForm = ref(null);
const renameName = ref("");
const renameError = ref("");
const renaming = ref(false);
const listToRename = ref(null);

// Delete dialog
const deleteDialog = ref(false);
const deleteError = ref("");
const deleting = ref(false);
const listToDelete = ref(null);

async function loadLists() {
  loading.value = true;
  errorMessage.value = "";
  try {
    const res = await listServices.getLists();
    lists.value = res.data;
  } catch (err) {
    errorMessage.value = apiMessage(err, "Could not load your lists.");
  } finally {
    loading.value = false;
  }
}

function openNewList() {
  newListName.value = "";
  newListError.value = "";
  newListDialog.value = true;
}

async function createList() {
  newListError.value = "";
  const { valid } = await newListForm.value.validate();
  if (!valid) {
    return;
  }

  creating.value = true;
  try {
    const res = await listServices.createList({ name: newListName.value.trim() });
    lists.value.push(res.data);
    sortLists();
    newListDialog.value = false;
  } catch (err) {
    newListError.value = apiMessage(err, "Could not create the list.");
  } finally {
    creating.value = false;
  }
}

function openRename(list) {
  listToRename.value = list;
  renameName.value = list.name;
  renameError.value = "";
  renameDialog.value = true;
}

async function renameList() {
  renameError.value = "";
  const { valid } = await renameForm.value.validate();
  if (!valid) {
    return;
  }

  renaming.value = true;
  try {
    const res = await listServices.updateList(listToRename.value.id, { name: renameName.value.trim() });
    lists.value = lists.value.map((list) => (list.id === res.data.id ? res.data : list));
    sortLists();
    renameDialog.value = false;
  } catch (err) {
    renameError.value = apiMessage(err, "Could not rename the list.");
  } finally {
    renaming.value = false;
  }
}

function openDelete(list) {
  listToDelete.value = list;
  deleteError.value = "";
  deleteDialog.value = true;
}

async function deleteList() {
  deleting.value = true;
  deleteError.value = "";
  try {
    await listServices.deleteList(listToDelete.value.id);
    lists.value = lists.value.filter((list) => list.id !== listToDelete.value.id);
    deleteDialog.value = false;
  } catch (err) {
    deleteError.value = apiMessage(err, "Could not delete the list.");
  } finally {
    deleting.value = false;
  }
}

// Items dialog (Feature 3)
const itemsDialog = ref(false);
const itemsList = ref(null);

function openItems(list) {
  itemsList.value = list;
  itemsDialog.value = true;
}

onMounted(loadLists);
</script>

<template>
  <v-container class="py-8" style="max-width: 900px">
    <div class="d-flex align-center mb-4">
      <h1 class="text-h4">My Lists</h1>
      <v-spacer />
      <v-btn color="primary" class="oc-cta" data-test="new-list-btn" @click="openNewList">+ New List</v-btn>
    </div>

    <v-alert v-if="errorMessage" type="error" class="mb-4" data-test="lists-error">{{ errorMessage }}</v-alert>

    <v-progress-linear v-if="loading" indeterminate color="primary" data-test="lists-loading" />

    <v-card v-else-if="lists.length === 0 && !errorMessage" class="pa-6 text-center" variant="outlined">
      <p class="text-body-1" data-test="lists-empty">No lists yet. Create your first list.</p>
    </v-card>

    <v-card v-else-if="lists.length > 0" variant="outlined">
      <v-list lines="one">
        <v-list-item v-for="list in lists" :key="list.id" :data-test="`list-row-${list.id}`">
          <v-list-item-title class="text-body-1">{{ list.name }}</v-list-item-title>
          <template #append>
            <v-btn
              icon="mdi-format-list-checks"
              size="small"
              variant="text"
              :aria-label="`View items for ${list.name}`"
              @click="openItems(list)"
            />
            <v-btn icon="mdi-pencil" size="small" variant="text" aria-label="Edit list" @click="openRename(list)" />
            <v-btn icon="mdi-delete" size="small" variant="text" color="error" aria-label="Delete list" @click="openDelete(list)" />
          </template>
        </v-list-item>
      </v-list>
    </v-card>

    <ListItemsDialog v-model="itemsDialog" :list="itemsList" />

    <!-- New list -->
    <v-dialog v-model="newListDialog" max-width="420">
      <v-card>
        <v-card-title>New list</v-card-title>
        <v-form ref="newListForm" data-test="new-list-form" @submit.prevent="createList">
          <v-card-text>
            <v-alert v-if="newListError" type="error" class="mb-3" data-test="new-list-error">{{ newListError }}</v-alert>
            <v-text-field v-model="newListName" name="listName" label="List name" :rules="nameRules" autofocus />
          </v-card-text>
          <v-card-actions>
            <v-spacer />
            <v-btn variant="text" @click="newListDialog = false">Cancel</v-btn>
            <v-btn type="submit" color="primary" class="oc-cta" :loading="creating">Create</v-btn>
          </v-card-actions>
        </v-form>
      </v-card>
    </v-dialog>

    <!-- Rename list -->
    <v-dialog v-model="renameDialog" max-width="420">
      <v-card>
        <v-card-title>Rename list</v-card-title>
        <v-form ref="renameForm" data-test="rename-list-form" @submit.prevent="renameList">
          <v-card-text>
            <v-alert v-if="renameError" type="error" class="mb-3" data-test="rename-list-error">{{ renameError }}</v-alert>
            <v-text-field v-model="renameName" name="renameListName" label="List name" :rules="nameRules" autofocus />
          </v-card-text>
          <v-card-actions>
            <v-spacer />
            <v-btn variant="text" @click="renameDialog = false">Cancel</v-btn>
            <v-btn type="submit" color="primary" :loading="renaming">Save</v-btn>
          </v-card-actions>
        </v-form>
      </v-card>
    </v-dialog>

    <!-- Delete list -->
    <v-dialog v-model="deleteDialog" max-width="420">
      <v-card>
        <v-card-title>Delete list?</v-card-title>
        <v-card-text>
          <v-alert v-if="deleteError" type="error" class="mb-3" data-test="delete-list-error">{{ deleteError }}</v-alert>
          Delete <strong>{{ listToDelete?.name }}</strong>? This cannot be undone.
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="deleteDialog = false">Cancel</v-btn>
          <v-btn color="error" data-test="confirm-delete-list" :loading="deleting" @click="deleteList">Delete</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

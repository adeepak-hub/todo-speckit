<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import { clearSession, getSessionUser } from "../config/session.js";
import EditProfileDialog from "./EditProfileDialog.vue";

const router = useRouter();
const user = ref(getSessionUser());
const menuOpen = ref(false);
const editProfileOpen = ref(false);

const fullName = computed(() => [user.value?.fName, user.value?.lName].filter(Boolean).join(" "));

function refreshUser() {
  user.value = getSessionUser();
}

onMounted(() => {
  window.addEventListener("user-logged-in", refreshUser);
  window.addEventListener("user-logged-out", refreshUser);
});

onBeforeUnmount(() => {
  window.removeEventListener("user-logged-in", refreshUser);
  window.removeEventListener("user-logged-out", refreshUser);
});

function openEditProfile() {
  menuOpen.value = false;
  editProfileOpen.value = true;
}

async function logOut() {
  menuOpen.value = false;
  try {
    await authServices.logoutUser();
  } catch {
    // Server session may already be gone; still sign out locally.
  } finally {
    clearSession();
    await router.push({ name: "login" });
  }
}
</script>

<template>
  <v-app-bar color="primary" density="comfortable" flat>
    <v-app-bar-title class="font-weight-bold">Todo</v-app-bar-title>
    <template #append>
      <v-menu v-model="menuOpen" location="bottom end" :close-on-content-click="false">
        <template #activator="{ props: activatorProps }">
          <v-btn
            icon="mdi-account-circle"
            v-bind="activatorProps"
            aria-label="Open profile menu"
            data-test="profile-menu-btn"
          />
        </template>

        <v-card min-width="280" data-test="profile-menu">
          <v-list>
            <v-list-item :title="fullName" data-test="profile-summary">
              <v-list-item-subtitle data-test="profile-username">{{ user?.username }}</v-list-item-subtitle>
              <v-list-item-subtitle data-test="profile-email">{{ user?.email }}</v-list-item-subtitle>
            </v-list-item>
          </v-list>
          <v-card-actions class="px-4">
            <v-btn color="primary" variant="flat" class="oc-cta" data-test="edit-profile-btn" @click="openEditProfile">
              Edit Profile
            </v-btn>
          </v-card-actions>
          <v-divider />
          <v-list density="compact">
            <v-list-item prepend-icon="mdi-logout" title="Log out" data-test="logout-item" @click="logOut" />
          </v-list>
        </v-card>
      </v-menu>
    </template>
  </v-app-bar>

  <EditProfileDialog v-model="editProfileOpen" @saved="refreshUser" />
</template>

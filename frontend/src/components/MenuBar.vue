<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import { clearSession, getSessionUser } from "../config/session.js";

const router = useRouter();
const user = ref(getSessionUser());
const signingOut = ref(false);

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

async function signOut() {
  signingOut.value = true;
  try {
    await authServices.logoutUser();
  } catch {
    // Server session may already be gone; still sign out locally.
  } finally {
    clearSession();
    signingOut.value = false;
    await router.push({ name: "login" });
  }
}
</script>

<template>
  <v-app-bar color="primary" density="comfortable" flat>
    <v-app-bar-title class="font-weight-bold">Todo</v-app-bar-title>
    <template #append>
      <span class="text-body-2 mr-3" data-test="menu-user-name">{{ fullName }}</span>
      <v-btn variant="outlined" :loading="signingOut" @click="signOut">Sign out</v-btn>
    </template>
  </v-app-bar>
</template>

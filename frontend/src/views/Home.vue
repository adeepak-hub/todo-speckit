<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import { clearSession, getSessionUser } from "../config/session.js";

const router = useRouter();
const user = getSessionUser();
const signingOut = ref(false);

async function signOut() {
  signingOut.value = true;
  try {
    await authServices.logoutUser();
  } catch {
    // Session may already be gone on the server; still clear it locally.
  } finally {
    clearSession();
    signingOut.value = false;
    await router.push({ name: "login" });
  }
}
</script>

<template>
  <v-container class="fill-height d-flex align-center justify-center">
    <v-card class="pa-6 text-center" width="100%" max-width="480" elevation="2">
      <h1 class="text-h5 mb-2">Welcome, {{ user?.fName }}!</h1>
      <p class="text-body-1 mb-6">You are signed in. Your todo lists arrive in the next feature.</p>
      <v-btn color="primary" variant="outlined" :loading="signingOut" @click="signOut">Sign out</v-btn>
    </v-card>
  </v-container>
</template>

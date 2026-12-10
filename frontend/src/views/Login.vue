<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import { saveSession } from "../config/session.js";

const router = useRouter();

const form = ref(null);
const username = ref("");
const password = ref("");
const loading = ref(false);
const errorMessage = ref("");

const usernameRules = [(value) => !!value?.trim() || "Username is required."];
const passwordRules = [(value) => !!value || "Password is required."];

async function signIn() {
  errorMessage.value = "";
  const { valid } = await form.value.validate();
  if (!valid) {
    return;
  }

  loading.value = true;
  try {
    const res = await authServices.loginUser({ username: username.value.trim(), password: password.value });
    saveSession(res.data);
    await router.push({ name: "home" });
  } catch (err) {
    errorMessage.value = err.response?.data?.message || "Sign in failed. Please try again.";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <v-container class="fill-height d-flex align-center justify-center">
    <v-card class="pa-6" width="100%" max-width="420" elevation="2">
      <h1 class="text-h5 mb-1">Sign in</h1>
      <p class="text-body-2 text-medium-emphasis mb-4">Welcome back to your todo lists.</p>

      <v-alert v-if="errorMessage" type="error" class="mb-4" data-test="login-error">{{ errorMessage }}</v-alert>

      <v-form ref="form" @submit.prevent="signIn">
        <v-text-field
          v-model="username"
          name="username"
          label="Username"
          autocomplete="username"
          :rules="usernameRules"
          class="mb-2"
        />
        <v-text-field
          v-model="password"
          name="password"
          label="Password"
          type="password"
          autocomplete="current-password"
          :rules="passwordRules"
          class="mb-2"
        />
        <v-btn type="submit" color="primary" block size="large" class="oc-cta" :loading="loading">Sign in</v-btn>
      </v-form>

      <div class="text-body-2 text-center mt-4">
        New here?
        <router-link :to="{ name: 'register' }">Create an account</router-link>
      </div>
    </v-card>
  </v-container>
</template>

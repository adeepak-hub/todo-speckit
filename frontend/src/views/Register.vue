<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import { saveSession } from "../config/session.js";
import { emailRules } from "../config/validation.js";

const router = useRouter();

const form = ref(null);
const fName = ref("");
const lName = ref("");
const email = ref("");
const username = ref("");
const password = ref("");
const confirmPassword = ref("");
const loading = ref(false);
const errorMessage = ref("");

const required = (label) => [(value) => !!value?.trim() || `${label} is required.`];
const passwordRules = [
  (value) => !!value || "Password is required.",
  (value) => (value?.length ?? 0) >= 8 || "Password must be at least 8 characters.",
];
const confirmRules = [(value) => value === password.value || "Passwords do not match."];

async function createAccount() {
  errorMessage.value = "";
  const { valid } = await form.value.validate();
  if (!valid) {
    return;
  }

  loading.value = true;
  try {
    const res = await authServices.registerUser({
      fName: fName.value.trim(),
      lName: lName.value.trim(),
      email: email.value.trim(),
      username: username.value.trim(),
      password: password.value,
    });
    saveSession(res.data);
    await router.push({ name: "home" });
  } catch (err) {
    errorMessage.value = err.response?.data?.message || "Could not create your account. Please try again.";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <v-container class="fill-height d-flex align-center justify-center">
    <v-card class="pa-6" width="100%" max-width="480" elevation="2">
      <h1 class="text-h5 mb-1">Create account</h1>
      <p class="text-body-2 text-medium-emphasis mb-4">Sign up to start organizing your todos.</p>

      <v-alert v-if="errorMessage" type="error" class="mb-4" data-test="register-error">{{ errorMessage }}</v-alert>

      <v-form ref="form" @submit.prevent="createAccount">
        <v-row density="comfortable">
          <v-col cols="12" sm="6">
            <v-text-field v-model="fName" name="fName" label="First name" :rules="required('First name')" />
          </v-col>
          <v-col cols="12" sm="6">
            <v-text-field v-model="lName" name="lName" label="Last name" :rules="required('Last name')" />
          </v-col>
        </v-row>
        <v-text-field v-model="email" name="email" label="Email" type="email" autocomplete="email" :rules="emailRules" class="mb-2" />
        <v-text-field v-model="username" name="username" label="Username" autocomplete="username" :rules="required('Username')" class="mb-2" />
        <v-text-field
          v-model="password"
          name="password"
          label="Password"
          type="password"
          autocomplete="new-password"
          :rules="passwordRules"
          class="mb-2"
        />
        <v-text-field
          v-model="confirmPassword"
          name="confirmPassword"
          label="Confirm password"
          type="password"
          autocomplete="new-password"
          :rules="confirmRules"
          class="mb-2"
        />
        <v-btn type="submit" color="primary" block size="large" class="oc-cta" :loading="loading">Create account</v-btn>
      </v-form>

      <div class="text-body-2 text-center mt-4">
        Already have an account?
        <router-link :to="{ name: 'login' }">Sign in</router-link>
      </div>
    </v-card>
  </v-container>
</template>

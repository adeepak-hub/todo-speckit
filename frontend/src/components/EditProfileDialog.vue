<script setup>
import { ref, watch } from "vue";
import userServices from "../services/userServices.js";
import { getSessionUser, saveSession } from "../config/session.js";
import { emailRules } from "../config/validation.js";

const props = defineProps({
  modelValue: { type: Boolean, default: false },
});
const emit = defineEmits(["update:modelValue", "saved"]);

const form = ref(null);
const fName = ref("");
const lName = ref("");
const email = ref("");
const username = ref("");
const password = ref("");
const confirmPassword = ref("");
const saving = ref(false);
const errorMessage = ref("");

const required = (label) => [(value) => !!value?.trim() || `${label} is required.`];
const passwordRules = [(value) => !value || value.length >= 8 || "Password must be at least 8 characters."];
const confirmRules = [(value) => (value || "") === (password.value || "") || "Passwords do not match."];

function fill(source) {
  fName.value = source?.fName ?? "";
  lName.value = source?.lName ?? "";
  email.value = source?.email ?? "";
  username.value = source?.username ?? "";
}

async function prefill() {
  const user = getSessionUser();
  errorMessage.value = "";
  password.value = "";
  confirmPassword.value = "";
  fill(user);

  if (!user?.userId) {
    return;
  }

  try {
    const res = await userServices.getUser(user.userId);
    fill(res.data);
  } catch {
    // Keep the session values if the profile cannot be fetched.
  }
}

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      prefill();
    }
  },
  { immediate: true }
);

function close() {
  emit("update:modelValue", false);
}

async function save() {
  errorMessage.value = "";
  const { valid } = await form.value.validate();
  if (!valid) {
    return;
  }

  const user = getSessionUser();
  const payload = {
    fName: fName.value.trim(),
    lName: lName.value.trim(),
    email: email.value.trim(),
    username: username.value.trim(),
  };
  if (password.value) {
    payload.password = password.value;
  }

  saving.value = true;
  try {
    const res = await userServices.updateUser(user.userId, payload);
    const { fName: f, lName: l, email: e, username: u } = res.data;
    saveSession({ ...user, fName: f, lName: l, email: e, username: u });
    emit("saved", res.data);
    close();
  } catch (err) {
    errorMessage.value = err?.response?.data?.message || "Could not update your profile.";
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <v-dialog :model-value="modelValue" max-width="520" @update:model-value="emit('update:modelValue', $event)">
    <v-card data-test="edit-profile-dialog">
      <v-card-title>Edit Profile</v-card-title>
      <v-form ref="form" data-test="edit-profile-form" @submit.prevent="save">
        <v-card-text>
          <v-alert v-if="errorMessage" type="error" class="mb-3" data-test="edit-profile-error">{{ errorMessage }}</v-alert>
          <v-row density="comfortable">
            <v-col cols="12" sm="6">
              <v-text-field v-model="fName" name="profileFName" label="First name" :rules="required('First name')" />
            </v-col>
            <v-col cols="12" sm="6">
              <v-text-field v-model="lName" name="profileLName" label="Last name" :rules="required('Last name')" />
            </v-col>
          </v-row>
          <v-text-field v-model="email" name="profileEmail" label="Email" type="email" :rules="emailRules" class="mb-2" />
          <v-text-field v-model="username" name="profileUsername" label="Username" :rules="required('Username')" class="mb-2" />
          <v-text-field
            v-model="password"
            name="profilePassword"
            label="New password (optional)"
            type="password"
            autocomplete="new-password"
            :rules="passwordRules"
            class="mb-2"
          />
          <v-text-field
            v-model="confirmPassword"
            name="profileConfirmPassword"
            label="Confirm new password"
            type="password"
            autocomplete="new-password"
            :rules="confirmRules"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" data-test="cancel-edit-profile" @click="close">Cancel</v-btn>
          <v-btn type="submit" color="primary" :loading="saving" data-test="save-profile">Save</v-btn>
        </v-card-actions>
      </v-form>
    </v-card>
  </v-dialog>
</template>

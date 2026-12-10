import { flushPromises } from "@vue/test-utils";

/** Render dialogs inline so tests can reach their content (Vuetify teleports real dialogs). */
export const dialogStub = {
  name: "VDialog",
  props: ["modelValue"],
  template: '<div v-if="modelValue" class="dialog-stub"><slot :is-active="modelValue" /></div>',
};

export function findButton(wrapper, text) {
  const button = wrapper.findAll("button").find((b) => b.text().trim() === text);
  if (!button) {
    throw new Error(`Button "${text}" not found`);
  }
  return button;
}

export async function click(wrapper, selectorOrText) {
  const target = selectorOrText.startsWith("[") || selectorOrText.startsWith(".")
    ? wrapper.find(selectorOrText)
    : findButton(wrapper, selectorOrText);
  await target.trigger("click");
  await flushPromises();
}

export async function submit(wrapper, formSelector) {
  await wrapper.find(formSelector).trigger("submit");
  await flushPromises();
}

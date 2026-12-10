import { flushPromises } from "@vue/test-utils";

export { dialogStub } from "./stubs.js";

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

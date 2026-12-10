import { h } from "vue";

/** Render dialogs inline so tests can reach their content (real Vuetify dialogs teleport to <body>). */
export const dialogStub = {
  name: "VDialog",
  props: { modelValue: { type: Boolean, default: false } },
  setup(props, { slots }) {
    return () => (props.modelValue ? h("div", { class: "dialog-stub" }, slots.default?.({ isActive: true })) : null);
  },
};

/** Inline menu: the activator toggles v-model; content renders while open. */
export const menuStub = {
  name: "VMenu",
  props: { modelValue: { type: Boolean, default: false } },
  emits: ["update:modelValue"],
  setup(props, { slots, emit }) {
    return () =>
      h("div", { class: "menu-stub" }, [
        slots.activator?.({
          isActive: props.modelValue,
          props: { onClick: () => emit("update:modelValue", !props.modelValue) },
        }),
        props.modelValue ? h("div", { class: "menu-content" }, slots.default?.()) : null,
      ]);
  },
};

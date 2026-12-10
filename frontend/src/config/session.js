import Utils from "./utils.js";

/** Save the login/register payload and notify layout components (e.g. MenuBar). */
export function saveSession(payload) {
  Utils.setStore("user", payload);
  window.dispatchEvent(new CustomEvent("user-logged-in", { detail: payload }));
}

/** Remove the stored session and notify layout components. */
export function clearSession() {
  Utils.removeItem("user");
  window.dispatchEvent(new CustomEvent("user-logged-out"));
}

export function getSessionUser() {
  const user = Utils.getStore("user");
  return user?.token ? user : null;
}

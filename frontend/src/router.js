import { createRouter, createWebHistory } from "vue-router";
import Dashboard from "./views/Dashboard.vue";
import Login from "./views/Login.vue";
import Register from "./views/Register.vue";
import { getSessionUser } from "./config/session.js";

export const routes = [
  { path: "/", name: "home", component: Dashboard },
  { path: "/login", name: "login", component: Login, meta: { public: true } },
  { path: "/register", name: "register", component: Register, meta: { public: true } },
  { path: "/:pathMatch(.*)*", redirect: { name: "home" } },
];

/** Feature 1 — protected routes need a session; signed-in users skip login/register. */
export function authGuard(to) {
  const signedIn = !!getSessionUser();
  const isPublic = to.meta?.public === true;

  if (!signedIn && !isPublic) {
    return { name: "login" };
  }
  if (signedIn && isPublic) {
    return { name: "home" };
  }
  return true;
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

router.beforeEach(authGuard);

export default router;

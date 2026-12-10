export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD_LENGTH = 8;

/** Trim a request value; non-strings become an empty string. */
export function clean(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function isValidEmail(value) {
  return EMAIL_REGEX.test(clean(value));
}

/** Parse a route id param; returns a positive integer or null. */
export function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** True for a real calendar date written as YYYY-MM-DD (rejects 2026-99-99, 2026-02-30). */
export function isValidDateOnly(value) {
  if (typeof value !== "string" || !DATE_ONLY_REGEX.test(value)) {
    return false;
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

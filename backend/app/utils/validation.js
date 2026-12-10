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

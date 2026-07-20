// Mirror of backend PasswordPolicy:
// uppercase + lowercase + digit + special character + min length 6.
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{6,}$/;

export const PASSWORD_MESSAGE =
  "Password must be at least 6 characters and contain an uppercase letter, " +
  "a lowercase letter, a number and a special character.";

export function isValidPassword(password) {
  return typeof password === "string" && PASSWORD_REGEX.test(password);
}

export function passwordChecks(password) {
  const p = password || "";
  return {
    upper:   /[A-Z]/.test(p),
    lower:   /[a-z]/.test(p),
    digit:   /\d/.test(p),
    special: /[^A-Za-z0-9]/.test(p),
    length:  p.length >= 6,
  };
}

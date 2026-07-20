/**
 * roles.js — central role helpers.
 *
 * The top-level administrator role is SUPER_ADMIN. Legacy "ADMIN" is still
 * treated as top-level so any pre-existing accounts keep working.
 */
export const ALL_ROLES = ["SUPER_ADMIN", "ADMIN", "MANAGER", "USER"];

/** True for the top administrator (SUPER_ADMIN, or legacy ADMIN). */
export function isSuperAdmin(role) {
  return role === "SUPER_ADMIN" || role === "ADMIN";
}

/** True for anyone who can manage others: super admin or manager. */
export function isManagerOrAbove(role) {
  return isSuperAdmin(role) || role === "MANAGER";
}

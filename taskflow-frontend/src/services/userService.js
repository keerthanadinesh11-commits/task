/**
 * services/userService.js
 *
 * user-service endpoints (via gateway):
 *   GET /users            -> all profiles (ADMIN | MANAGER | USER)
 *   GET /users/all-users  -> all users    (ADMIN only)
 *
 * Note: creating a user (with credentials) goes through auth-service via
 * authService.adminCreateUser(...) so the new user can log in immediately.
 */
import api from "./api";

export const getAllUsers   = () => api.get("/users").then(r => r.data);
export const getTeam       = (managerEmail) =>
  api.get("/users/team", { params: managerEmail ? { managerEmail } : {} }).then(r => r.data);
export const getAdminUsers = () => api.get("/users/all-users").then(r => r.data);
export const deleteUser    = (id) => api.delete(`/users/${id}`).then(r => r.data);

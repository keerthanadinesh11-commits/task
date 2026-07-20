/**
 * services/authService.js
 *
 * Auth-service endpoints (via gateway):
 *   POST /auth/register      body: { username, email, password }
 *   POST /auth/login         body: { email, password }            -> { token, username, role }
 *   POST /auth/admin/users   body: { username, email, password, role }   (ADMIN only)
 *   PUT  /auth/password      body: { currentPassword, newPassword }       (authenticated)
 */
import api from "./api";

export function saveSession(token, user) {
  localStorage.setItem("tf_token", token);
  localStorage.setItem("tf_user", JSON.stringify(user));
}

export function getToken() {
  return localStorage.getItem("tf_token");
}

export function getUser() {
  try {
    const raw = localStorage.getItem("tf_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function isAuthenticated() {
  return Boolean(getToken());
}

export function clearSession() {
  localStorage.removeItem("tf_token");
  localStorage.removeItem("tf_user");
}

export function logout() {
  clearSession();
}

export async function login(email, password) {
  const { data } = await api.post("/auth/login", { email, password });
  // Always store email so user.email is available throughout the app
  const userObj = { username: data.username, role: data.role, email };
  saveSession(data.token, userObj);
  return { ...data, email };
}

/**
 * Self-service registration.
 * @param role       "USER" or "MANAGER"
 * @param department department value (see utils/departments.js)
 */
export async function register(username, email, password, role = "USER", department) {
  const { data } = await api.post("/auth/register", {
    username, email, password, role, department,
  });
  return data.message || "Registered successfully";
}

/** Approved managers, optionally filtered by department. Public endpoint. */
export async function getApprovedManagers(department) {
  const { data } = await api.get("/auth/managers/approved", {
    params: department ? { department } : {},
  });
  return data;
}

/** SUPER_ADMIN: list managers, optionally by status (PENDING/APPROVED/REJECTED). */
export async function getManagers(status) {
  const { data } = await api.get("/auth/managers", {
    params: status ? { status } : {},
  });
  return data;
}

/** SUPER_ADMIN: approve a pending manager. */
export async function approveManager(id) {
  const { data } = await api.put(`/auth/managers/${id}/approve`);
  return data;
}

/** SUPER_ADMIN: reject a pending manager. */
export async function rejectManager(id) {
  const { data } = await api.put(`/auth/managers/${id}/reject`);
  return data;
}

export async function adminCreateUser({ username, email, password, role }) {
  const { data } = await api.post("/auth/admin/users", {
    username, email, password, role: role || "USER",
  });
  return data;
}

export async function changePassword(currentPassword, newPassword) {
  const { data } = await api.put("/auth/password", { currentPassword, newPassword });
  return data.message || "Password updated successfully";
}

// ── Forgot-password flow ──────────────────────────────────────────────────────

export async function forgotPassword(email) {
  const { data } = await api.post("/auth/forgot-password", { email });
  return data.message;
}

export async function verifyOtp(email, otp) {
  const { data } = await api.post("/auth/verify-otp", { email, otp });
  return data.message;
}

export async function resetPassword(email, otp, newPassword) {
  const { data } = await api.post("/auth/reset-password", { email, otp, newPassword });
  return data.message;
}

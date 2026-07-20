import api from "./api";

export const getProfile = () => api.get("/users/profile").then(r => r.data);

export const updateProfile = (data) =>
  api.put("/users/profile", data).then(r => r.data);

export const sendOtp = () =>
  api.post("/users/send-otp").then(r => r.data);

export const verifyOtp = (otp) =>
  api.post("/users/verify-otp", { otp }).then(r => r.data);

/**
 * Change password flow (from Profile page — OTP already verified):
 * 1. Verify OTP + record activity in user-service
 * 2. Update actual password hash in auth-service (no current-password needed)
 */
export const changePassword = async (otp, newPassword) => {
  // Step 1: verify OTP and record activity
  await api.post("/users/change-password", { otp, newPassword });
  // Step 2: update the real credential
  await api.put("/auth/password/direct", { newPassword });
  return { message: "Password changed successfully" };
};

export const uploadPhoto = (file) => {
  const fd = new FormData();
  fd.append("file", file);
  // Do NOT set Content-Type manually — browser must set multipart boundary
  return api.post("/users/upload-photo", fd, {
    headers: { "Content-Type": undefined },
    timeout: 30000,
  }).then(r => r.data);
};

export const deleteAccount = (otp) =>
  api.delete("/users/delete-account", { data: { otp } }).then(r => r.data);

export const getPhotoUrl = (filename) =>
  filename
    ? `${process.env.REACT_APP_API_BASE_URL || "http://localhost:8080"}/users/profile-photo/${filename}`
    : null;

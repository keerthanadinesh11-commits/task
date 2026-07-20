/**
 * services/api.js
 * Central Axios instance — all requests go through API Gateway at :8080
 * Request interceptor adds: Authorization: Bearer <token>
 * Response interceptor clears session + redirects on 401
 */
import axios from "axios";

const api = axios.create({
  baseURL: process.env.REACT_APP_API_BASE_URL || "http://localhost:8080",
  headers: { "Content-Type": "application/json" },
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("tf_token");
  if (token) config.headers["Authorization"] = `Bearer ${token}`;
  return config;
}, (err) => Promise.reject(err));

api.interceptors.response.use((res) => res, (err) => {
  if (err.response?.status === 401) {
    localStorage.removeItem("tf_token");
    localStorage.removeItem("tf_user");
    window.location.href = "/login";
  }
  return Promise.reject(err);
});

export default api;

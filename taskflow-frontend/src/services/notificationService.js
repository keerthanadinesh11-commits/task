/**
 * services/notificationService.js
 *
 * Backend: notification-service (port 8084) via API Gateway /notifications/**
 *
 * Endpoints:
 *   GET /notifications      → all notifications
 *   GET /notifications/{id} → single notification
 *
 * NotificationDto: { id, message, userId }
 * Notifications are created automatically by task-service when tasks are
 * assigned or completed — no manual creation endpoint on the frontend.
 */
import api from "./api";

export const getAllNotifications = () => api.get("/notifications").then(r => r.data);
export const getNotification    = (id) => api.get(`/notifications/${id}`).then(r => r.data);

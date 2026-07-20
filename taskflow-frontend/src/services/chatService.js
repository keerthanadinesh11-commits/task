/**
 * chatService.js
 *
 * Frontend service for chat API calls through the API Gateway.
 *
 * APIs:
 *   POST /chat/send                  → send a message
 *   GET  /chat/messages/{taskId}     → get all messages for a task
 *   GET  /chat/unread/{taskId}       → get unread count for a task
 *   GET  /chat/unread/total          → get total unread count
 */
import api from "./api";

/**
 * Send a chat message for a specific task.
 * @param {number} taskId   - the task ID
 * @param {string} content  - the message text
 */
export async function sendMessage(taskId, content) {
  const res = await api.post("/chat/send", { taskId, content });
  return res.data;
}

/**
 * Get all chat messages for a task.
 * Also marks messages as read on the backend.
 * @param {number} taskId - the task ID
 */
export async function getMessages(taskId) {
  const res = await api.get(`/chat/messages/${taskId}`);
  return res.data;
}

/**
 * Get unread message count for a specific task.
 * @param {number} taskId - the task ID
 */
export async function getUnreadCount(taskId) {
  const res = await api.get(`/chat/unread/${taskId}`);
  return res.data.unreadCount;
}

/**
 * Get total unread messages across all tasks.
 */
export async function getTotalUnread() {
  const res = await api.get("/chat/unread/total");
  return res.data.totalUnread;
}

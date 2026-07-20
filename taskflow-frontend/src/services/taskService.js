/**
 * services/taskService.js — includes file upload/download support
 */
import api from "./api";

export const getAllTasks = () => api.get("/tasks").then(r => r.data);
export const createTask = (dto) => api.post("/tasks", dto).then(r => r.data);
export const updateTask = (id, dto) => api.put(`/tasks/${id}`, dto).then(r => r.data);

/**
 * Assign a task — always uses multipart/form-data.
 * IMPORTANT: do NOT set Content-Type manually — browser must set it
 * with the correct multipart boundary automatically.
 */
export const assignTask = (dto, file) => {
  const formData = new FormData();
  formData.append("task", new Blob([JSON.stringify(dto)], { type: "application/json" }));
  if (file) {
    formData.append("file", file);
  }
  return api.post("/tasks/assign", formData, {
    headers: { "Content-Type": undefined },
  }).then(r => r.data);
};

/**
 * User uploads completed work file.
 * IMPORTANT: do NOT set Content-Type manually — let the browser
 * automatically set multipart/form-data with the correct boundary.
 */
export const uploadCompletedFile = (taskId, file) => {
  const formData = new FormData();
  formData.append("file", file);
  return api.post(`/tasks/${taskId}/upload-completed`, formData, {
    headers: { "Content-Type": undefined },
    timeout: 60000, // 60s timeout for large files
  }).then(r => r.data);
};

/**
 * Download the file admin attached (triggers browser download).
 */
export const downloadAssignedFile = async (taskId, fileName) => {
  const res = await api.get(`/tasks/${taskId}/download-assigned`, { responseType: "blob" });
  triggerDownload(res.data, fileName || "task-file");
};

/**
 * Download the completed file user uploaded (triggers browser download).
 */
export const downloadCompletedFile = async (taskId, fileName) => {
  const res = await api.get(`/tasks/${taskId}/download-completed`, { responseType: "blob" });
  triggerDownload(res.data, fileName || "completed-file");
};

/**
 * Admin deletes the completed file uploaded by user.
 */
export const deleteCompletedFile = (taskId) =>
  api.delete(`/tasks/${taskId}/completed-file`).then(r => r.data);

/** Helper: creates a temporary anchor and clicks it to trigger browser download */
function triggerDownload(data, fileName) {
  const url = window.URL.createObjectURL(new Blob([data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", fileName);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

/**
 * TasksPage.jsx
 *
 * task-service endpoints (via gateway):
 *   GET    /tasks          (any role)
 *   POST   /tasks          (ADMIN | MANAGER)
 *   POST   /tasks/assign   (ADMIN; status forced to ASSIGNED)
 *   PUT    /tasks/{id}     (ADMIN | task assignee)
 *
 * Tasks returned by the server include a `canEdit` flag that the frontend
 * uses to decide whether to show the Edit button — the server is the source
 * of truth for authorization.
 */
import React, { useState, useEffect, useCallback } from "react";
import Navbar from "../components/Navbar";
import ChatWindow from "../components/ChatWindow";
import Modal from "../components/Modal";
import StatusBadge from "../components/StatusBadge";
import Button from "../components/Button";
import FormField from "../components/FormField";
import Alert from "../components/Alert";
import { useAuth } from "../context/AuthContext";
import { getAllTasks, createTask, assignTask, updateTask, uploadCompletedFile, downloadAssignedFile, downloadCompletedFile, deleteCompletedFile } from "../services/taskService";
import { getUnreadCount } from "../services/chatService";
import { getAllUsers } from "../services/userService";

const STATUSES = ["PENDING", "ASSIGNED", "IN_PROGRESS", "COMPLETED"];

/**
 * Assignee picker backed by the server-scoped user list.
 * Defined at module scope so React keeps the same component identity across
 * renders — defining it inline would remount the field and drop focus.
 * Falls back to free-text entry if the user list failed to load, so task
 * assignment never becomes impossible.
 */
function AssigneeSelect({ users, failed, value, onChange, disabled }) {
  if (failed) {
    return (
      <input className="tf-input" style={{ paddingLeft:"0.9rem" }}
        placeholder="Email of assignee"
        value={value || ""} onChange={e => onChange(e.target.value)} disabled={disabled} />
    );
  }
  // Keep an unknown pre-existing value selectable rather than silently dropping it.
  const known = users.some(u => (u.email || "").toLowerCase() === (value || "").toLowerCase());
  return (
    <select className="tf-input" style={{ paddingLeft:"0.9rem" }}
      value={value || ""} onChange={e => onChange(e.target.value)} disabled={disabled}>
      <option value="">Select an assignee…</option>
      {!known && value && <option value={value}>{value}</option>}
      {users.map(u => (
        <option key={u.id ?? u.email} value={u.email}>
          {u.username ? `${u.username} — ${u.email}` : u.email}
        </option>
      ))}
    </select>
  );
}

export default function TasksPage() {
  const { user } = useAuth();
  const role = user?.role || "";
  const email = user?.email || "";
  const isAdmin   = role === "ADMIN" || role === "SUPER_ADMIN";
  const canCreate = role === "ADMIN" || role === "SUPER_ADMIN" || role === "MANAGER";

  const [tasks,   setTasks]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [showAssign, setShowAssign] = useState(false);
  const [editTask,   setEditTask]   = useState(null);

  const [createForm, setCreateForm] = useState({ title:"", description:"", assignee:"", status:"PENDING" });
  const [assignForm, setAssignForm] = useState({ title:"", description:"", assignee:"" });
  const [editForm,   setEditForm]   = useState({ title:"", description:"", status:"", assignee:"" });
  const [submitting, setSubmitting] = useState(false);
  const [formError,  setFormError]  = useState("");

  // Chat state
  const [chatTask, setChatTask] = useState(null); // { id, title }
  const [unreadCounts, setUnreadCounts] = useState({}); // { taskId: count }

  // File state
  const [assignFile, setAssignFile] = useState(null); // file to attach when assigning
  const [uploadingTask, setUploadingTask] = useState(null); // task being uploaded to
  const [uploadFile, setUploadFile] = useState(null); // file user is uploading

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      setTasks(await getAllTasks());
    } catch (e) {
      setError(e.response?.data?.message || e.response?.data?.error || "Failed to load tasks.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Assignable users for the Assignee dropdowns.
  // /users is server-scoped: an admin gets everyone, a manager gets only their
  // own direct reports — so a manager can never assign outside their team.
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [usersError, setUsersError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await getAllUsers();
        if (cancelled) return;
        const list = (Array.isArray(data) ? data : [])
          .filter(u => u.email)
          .sort((a, b) => (a.username || a.email).localeCompare(b.username || b.email));
        setAssignableUsers(list);
        setUsersError(false);
      } catch (e) {
        if (!cancelled) { setAssignableUsers([]); setUsersError(true); }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  /**
   * Assignee picker. Falls back to a plain text input if the user list
   * could not be loaded, so task assignment never becomes impossible.
   */
  const renderAssignee = (value, onChange, disabled) => (
    <AssigneeSelect users={assignableUsers} failed={usersError}
      value={value} onChange={onChange} disabled={disabled} />
  );

  // Poll unread message counts every 10 seconds
  useEffect(() => {
    const fetchUnread = async () => {
      const counts = {};
      for (const task of tasks) {
        try {
          const n = await getUnreadCount(task.id);
          if (n > 0) counts[task.id] = n;
        } catch { /* ignore */ }
      }
      setUnreadCounts(counts);
    };
    if (tasks.length > 0) fetchUnread();
    const interval = setInterval(() => { if (tasks.length > 0) fetchUnread(); }, 10000);
    return () => clearInterval(interval);
  }, [tasks]);

  // Browser push notification when new unread messages arrive
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  const showPushNotification = (title, body) => {
    if ("Notification" in window && Notification.permission === "granted") {
      const n = new Notification(title, { body, icon: "/logo192.png" });
      n.onclick = () => { window.focus(); n.close(); };
    }
  };

  // Decide if the user may edit this row. Prefer the server-computed flag;
  // fall back to a client-side check that mirrors the server policy.
  const canEditTask = (task) => {
    if (typeof task.canEdit === "boolean") return task.canEdit;
    if (isAdmin) return true;
    return task.assignee && task.assignee.toLowerCase() === email.toLowerCase();
  };

  const handleCreate = async (e) => {
    e.preventDefault(); setFormError("");
    if (!createForm.title.trim()) { setFormError("Title is required."); return; }
    setSubmitting(true);
    try {
      await createTask(createForm);
      setShowCreate(false);
      setCreateForm({ title:"", description:"", assignee:"", status:"PENDING" });
      await load();
    } catch (e) {
      setFormError(e.response?.data?.message || e.response?.data?.error || "Failed to create task.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault(); setFormError("");
    if (!assignForm.title.trim()) { setFormError("Title is required."); return; }
    if (!assignForm.assignee.trim()) { setFormError("Assignee is required."); return; }
    setSubmitting(true);
    try {
      await assignTask(assignForm, assignFile);
      setShowAssign(false);
      setAssignForm({ title:"", description:"", assignee:"" });
      setAssignFile(null);
      await load();
    } catch (e) {
      setFormError(e.response?.data?.message || e.response?.data?.error || "Failed to assign task.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadCompleted = async (e) => {
    e.preventDefault();
    if (!uploadFile) return;
    setSubmitting(true);
    setFormError("");
    try {
      await uploadCompletedFile(uploadingTask.id, uploadFile);
      setUploadingTask(null);
      setUploadFile(null);
      await load();
    } catch (err) {
      console.error("[Upload Error]", err.response?.status, err.response?.data);
      const msg = err.response?.data?.message
               || err.response?.data?.error
               || (err.response?.status === 403
                 ? "Not authorized. Make sure your email matches the task assignee exactly."
                 : err.response?.status === 413
                 ? "File is too large. Maximum size is 10MB."
                 : err.response?.status === 500
                 ? "Server error: " + (err.response?.data?.message || "check task-service logs")
                 : "Upload failed (status " + (err.response?.status || "network error") + ")");
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (task) => {
    setEditTask(task);
    setEditForm({
      title:       task.title,
      description: task.description || "",
      status:      task.status,
      assignee:    task.assignee || "",
    });
    setFormError("");
  };

  const handleUpdate = async (e) => {
    e.preventDefault(); setFormError("");
    if (!editForm.title.trim()) { setFormError("Title is required."); return; }
    setSubmitting(true);
    try {
      await updateTask(editTask.id, editForm);
      setEditTask(null);
      await load();
    } catch (e) {
      const status = e.response?.status;
      if (status === 403) {
        setFormError("You are not authorized to update this task.");
      } else {
        setFormError(e.response?.data?.message || e.response?.data?.error || "Failed to update task.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fmtDate = (d) => d ? new Date(d).toLocaleString() : "—";

  return (
    <div className="tf-page">
      <Navbar />
      <main className="tf-main">

        <div className="tf-page-header">
          <div>
            <h1 className="tf-page-title"><i className="bi bi-kanban" /> Tasks</h1>
            <p className="tf-page-desc">
              {tasks.length} task{tasks.length !== 1 ? "s" : ""}
            </p>
          </div>
          <div style={{ display:"flex", gap:"0.6rem" }}>
            {isAdmin && (
              <button className="tf-btn tf-btn-secondary"
                onClick={() => { setShowAssign(true); setFormError(""); }}>
                <i className="bi bi-person-check" /> Assign Task
              </button>
            )}
            {canCreate && (
              <button className="tf-btn tf-btn-primary"
                onClick={() => { setShowCreate(true); setFormError(""); }}>
                <i className="bi bi-plus-lg" /> Create Task
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="tf-alert tf-alert-error">
            <i className="bi bi-exclamation-circle" /><span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="tf-loading"><span className="tf-spinner large" /> Loading tasks…</div>
        ) : tasks.length === 0 ? (
          <div className="tf-empty">
            <i className="bi bi-kanban" />
            <p>No tasks yet.{canCreate ? " Create the first one!" : ""}</p>
          </div>
        ) : (
          <div className="tf-panel" style={{ padding:0, overflow:"hidden" }}>
            <div className="tf-table-wrap">
              <table className="tf-table">
                <thead>
                  <tr>
                    <th>#</th><th>Title</th><th>Description</th>
                    <th>Status</th><th>Assignee</th>
                    <th>Assigned</th><th>Completed</th><th>Files</th><th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map(task => {
                    const editable = canEditTask(task);
                    return (
                      <tr key={task.id}>
                        <td><code style={{ fontSize:"0.75rem", color:"var(--tf-text-muted)" }}>{task.id}</code></td>
                        <td style={{ fontWeight:600, maxWidth:180 }}>{task.title}</td>
                        <td style={{ color:"var(--tf-text-muted)", maxWidth:200, fontSize:"0.82rem" }}>
                          {task.description || <em>—</em>}
                        </td>
                        <td><StatusBadge status={task.status} /></td>
                        <td>{task.assignee || <em style={{ color:"var(--tf-text-muted)" }}>Unassigned</em>}</td>
                        <td style={{ fontSize:"0.75rem", color:"var(--tf-text-muted)", whiteSpace:"nowrap" }}>{fmtDate(task.assignedTime)}</td>
                        <td style={{ fontSize:"0.75rem", color:"var(--tf-text-muted)", whiteSpace:"nowrap" }}>{fmtDate(task.completedTime)}</td>
                        {/* Files column */}
                        <td>
                          <div style={{ display:"flex", flexDirection:"column", gap:"0.3rem" }}>

                            {/* Admin attached file — everyone can download */}
                            {task.hasAssignedFile && (
                              <button
                                className="tf-chat-btn"
                                style={{ background:"rgba(46,204,113,0.1)", color:"#2ecc71", borderColor:"rgba(46,204,113,0.3)" }}
                                onClick={() => downloadAssignedFile(task.id, task.assignedFileOriginalName)}
                                title={`Download: ${task.assignedFileOriginalName || "task file"}`}
                              >
                                <i className="bi bi-download" />
                                {task.assignedFileOriginalName
                                  ? task.assignedFileOriginalName.length > 15
                                    ? task.assignedFileOriginalName.slice(0, 15) + "…"
                                    : task.assignedFileOriginalName
                                  : "Task File"}
                              </button>
                            )}

                            {/* Completed file uploaded by user */}
                            {task.hasCompletedFile && (
                              <div style={{ display:"flex", gap:"0.3rem", alignItems:"center" }}>
                                <button
                                  className="tf-chat-btn"
                                  style={{ background:"rgba(243,156,18,0.1)", color:"#f39c12", borderColor:"rgba(243,156,18,0.3)" }}
                                  onClick={() => downloadCompletedFile(task.id, task.completedFileOriginalName)}
                                  title={`Download: ${task.completedFileOriginalName || "completed file"}`}
                                >
                                  <i className="bi bi-file-earmark-check" />
                                  {task.completedFileOriginalName
                                    ? task.completedFileOriginalName.length > 12
                                      ? task.completedFileOriginalName.slice(0, 12) + "…"
                                      : task.completedFileOriginalName
                                    : "Completed"}
                                </button>
                                {/* Admin can delete the completed file */}
                                {isAdmin && (
                                  <button
                                    className="tf-icon-btn"
                                    style={{ color:"#e74c3c", background:"rgba(231,76,60,0.1)", border:"1px solid rgba(231,76,60,0.3)" }}
                                    onClick={async () => {
                                      if (window.confirm(`Delete completed file "${task.completedFileOriginalName}"?`)) {
                                        try {
                                          await deleteCompletedFile(task.id);
                                          await load();
                                        } catch { alert("Failed to delete file."); }
                                      }
                                    }}
                                    title="Delete completed file"
                                    aria-label="Delete completed file"
                                  >
                                    <i className="bi bi-trash" />
                                  </button>
                                )}
                              </div>
                            )}

                            {/* Upload button — shown to assignee always (even after upload, to re-upload) */}
                            {editable && (
                              <button
                                className="tf-chat-btn"
                                style={{ background:"rgba(78,140,255,0.1)", color:"#4e8cff", borderColor:"rgba(78,140,255,0.3)" }}
                                onClick={() => { setUploadingTask(task); setFormError(""); }}
                                title={task.hasCompletedFile ? "Re-upload completed work" : "Upload your completed work"}
                              >
                                <i className="bi bi-upload" />
                                {task.hasCompletedFile ? "Re-upload" : "Upload"}
                              </button>
                            )}

                            {/* Empty state */}
                            {!task.hasAssignedFile && !task.hasCompletedFile && !editable && (
                              <span style={{ color:"var(--tf-text-muted)", fontSize:"0.8rem" }}>—</span>
                            )}
                          </div>
                        </td>
                        {/* Action column */}
                        <td>
                          <div style={{ display:"flex", gap:"0.4rem", alignItems:"center", flexWrap:"wrap" }}>
                            {editable ? (
                              <button className="tf-icon-btn" onClick={() => openEdit(task)} title="Edit task" aria-label="Edit task">
                                <i className="bi bi-pencil" />
                              </button>
                            ) : (
                              <span style={{ color:"var(--tf-text-muted)", fontSize:"0.8rem" }}>—</span>
                            )}
                            {/* Chat: ADMIN/MANAGER see all, USER sees only their assigned tasks */}
                            {(isAdmin || role === "MANAGER" ||
                              (task.assignee && task.assignee.toLowerCase() === email.toLowerCase())) && (
                              <button
                                className="tf-chat-btn"
                                style={{ position:"relative" }}
                                onClick={() => {
                                  setChatTask({ id: task.id, title: task.title });
                                  setUnreadCounts(prev => ({ ...prev, [task.id]: 0 }));
                                }}
                                title="Chat about this task"
                                aria-label={`Chat about task ${task.id}`}
                              >
                                <i className="bi bi-chat-dots" /> Chat
                                {unreadCounts[task.id] > 0 && (
                                  <span className="tf-chat-unread-badge" style={{ position:"absolute", top:-6, right:-6 }}>
                                    {unreadCounts[task.id] > 99 ? "99+" : unreadCounts[task.id]}
                                  </span>
                                )}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {showCreate && (
        <Modal title="Create Task" onClose={() => setShowCreate(false)}>
          {formError && (
            <div className="tf-alert tf-alert-error" style={{ marginBottom:"1rem" }}>
              <i className="bi bi-exclamation-circle" /><span>{formError}</span>
            </div>
          )}
          <form onSubmit={handleCreate}>
            <div className="tf-field">
              <label className="tf-label">Title *</label>
              <input className="tf-input" style={{ paddingLeft:"0.9rem" }} placeholder="Task title"
                value={createForm.title} onChange={e => setCreateForm(f => ({ ...f, title: e.target.value }))} disabled={submitting} />
            </div>
            <div className="tf-field">
              <label className="tf-label">Description</label>
              <textarea className="tf-input tf-textarea" placeholder="Optional description"
                value={createForm.description} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} disabled={submitting} />
            </div>
            <div className="tf-field">
              <label className="tf-label">Assignee</label>
              {renderAssignee(createForm.assignee,
                v => setCreateForm(f => ({ ...f, assignee: v })), submitting)}
            </div>
            <div className="tf-field">
              <label className="tf-label">Status</label>
              <select className="tf-input tf-select" value={createForm.status}
                onChange={e => setCreateForm(f => ({ ...f, status: e.target.value }))} disabled={submitting}>
                {STATUSES.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div style={{ display:"flex", gap:"0.6rem", justifyContent:"flex-end", marginTop:"1.25rem" }}>
              <button type="button" className="tf-btn tf-btn-ghost" onClick={() => setShowCreate(false)} disabled={submitting}>Cancel</button>
              <button type="submit" className="tf-btn tf-btn-primary" disabled={submitting}>
                {submitting ? <><span className="tf-spinner" />Creating…</> : <><i className="bi bi-plus-lg" />Create Task</>}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {showAssign && (
        <Modal title="Assign Task" onClose={() => setShowAssign(false)}>
          <p style={{ fontSize:"0.82rem", color:"var(--tf-text-muted)", marginBottom:"1rem" }}>
            <i className="bi bi-shield-lock" style={{ marginRight:"0.3rem" }} />
            Status will be set to <strong>ASSIGNED</strong> automatically.
          </p>
          {formError && (
            <div className="tf-alert tf-alert-error" style={{ marginBottom:"1rem" }}>
              <i className="bi bi-exclamation-circle" /><span>{formError}</span>
            </div>
          )}
          <form onSubmit={handleAssign}>
            <div className="tf-field">
              <label className="tf-label">Title *</label>
              <input className="tf-input" style={{ paddingLeft:"0.9rem" }} placeholder="Task title"
                value={assignForm.title} onChange={e => setAssignForm(f => ({ ...f, title: e.target.value }))} disabled={submitting} />
            </div>
            <div className="tf-field">
              <label className="tf-label">Description</label>
              <textarea className="tf-input tf-textarea" placeholder="Optional description"
                value={assignForm.description} onChange={e => setAssignForm(f => ({ ...f, description: e.target.value }))} disabled={submitting} />
            </div>
            <div className="tf-field">
              <label className="tf-label">Assignee *</label>
              {renderAssignee(assignForm.assignee,
                v => setAssignForm(f => ({ ...f, assignee: v })), submitting)}
            </div>
            <div className="tf-field">
              <label className="tf-label">
                <i className="bi bi-paperclip" style={{ marginRight:"0.3rem" }} />
                Attach File <span style={{ color:"var(--tf-text-muted)", fontWeight:400 }}>(optional — user will download this)</span>
              </label>
              <input
                type="file"
                className="tf-input"
                style={{ padding:"0.4rem" }}
                onChange={e => setAssignFile(e.target.files[0] || null)}
                disabled={submitting}
              />
              {assignFile && (
                <p style={{ fontSize:"0.75rem", color:"#2ecc71", marginTop:"0.3rem" }}>
                  <i className="bi bi-check-circle" /> {assignFile.name} selected
                </p>
              )}
            </div>
            <div style={{ display:"flex", gap:"0.6rem", justifyContent:"flex-end", marginTop:"1.25rem" }}>
              <button type="button" className="tf-btn tf-btn-ghost" onClick={() => { setShowAssign(false); setAssignFile(null); }} disabled={submitting}>Cancel</button>
              <button type="submit" className="tf-btn tf-btn-primary" disabled={submitting}>
                {submitting ? <><span className="tf-spinner" />Assigning…</> : <><i className="bi bi-person-check" />Assign Task</>}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Upload Completed File Modal */}
      {uploadingTask && (
        <Modal title={`Upload Completed File — Task #${uploadingTask.id}`} onClose={() => { setUploadingTask(null); setUploadFile(null); }}>
          <p style={{ fontSize:"0.82rem", color:"var(--tf-text-muted)", marginBottom:"1rem" }}>
            <i className="bi bi-info-circle" style={{ marginRight:"0.3rem" }} />
            Upload your completed work file for: <strong>{uploadingTask.title}</strong>
          </p>
          {formError && (
            <div className="tf-alert tf-alert-error" style={{ marginBottom:"1rem" }}>
              <i className="bi bi-exclamation-circle" /><span>{formError}</span>
            </div>
          )}
          <form onSubmit={handleUploadCompleted}>
            <div className="tf-field">
              <label className="tf-label">Select Completed File *</label>
              <input
                type="file"
                className="tf-input"
                style={{ padding:"0.4rem" }}
                onChange={e => setUploadFile(e.target.files[0] || null)}
                disabled={submitting}
                required
              />
              {uploadFile && (
                <p style={{ fontSize:"0.75rem", color:"#2ecc71", marginTop:"0.3rem" }}>
                  <i className="bi bi-check-circle" /> {uploadFile.name} ready to upload
                </p>
              )}
            </div>
            <div style={{ display:"flex", gap:"0.6rem", justifyContent:"flex-end", marginTop:"1.25rem" }}>
              <button type="button" className="tf-btn tf-btn-ghost" onClick={() => { setUploadingTask(null); setUploadFile(null); }} disabled={submitting}>Cancel</button>
              <button type="submit" className="tf-btn tf-btn-primary" disabled={submitting || !uploadFile}>
                {submitting ? <><span className="tf-spinner" />Uploading…</> : <><i className="bi bi-upload" />Upload File</>}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {editTask && (
        <Modal title={`Edit Task #${editTask.id}`} onClose={() => setEditTask(null)}>
          {formError && (
            <div className="tf-alert tf-alert-error" style={{ marginBottom:"1rem" }}>
              <i className="bi bi-exclamation-circle" /><span>{formError}</span>
            </div>
          )}
          <form onSubmit={handleUpdate}>
            <div className="tf-field">
              <label className="tf-label">Title *</label>
              <input className="tf-input" style={{ paddingLeft:"0.9rem" }} placeholder="Task title"
                value={editForm.title} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} disabled={submitting} />
            </div>
            <div className="tf-field">
              <label className="tf-label">Description</label>
              <textarea className="tf-input tf-textarea" placeholder="Optional description"
                value={editForm.description} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} disabled={submitting} />
            </div>
            <div className="tf-field">
              <label className="tf-label">Assignee {!isAdmin && <span style={{ color:"var(--tf-text-muted)" }}>(admins only)</span>}</label>
              {renderAssignee(editForm.assignee,
                v => setEditForm(f => ({ ...f, assignee: v })), submitting || !isAdmin)}
            </div>
            <div className="tf-field">
              <label className="tf-label">Status</label>
              <select className="tf-input tf-select" value={editForm.status}
                onChange={e => setEditForm(f => ({ ...f, status: e.target.value }))} disabled={submitting}>
                {STATUSES.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <p style={{ fontSize:"0.76rem", color:"var(--tf-text-muted)", marginBottom:"0.25rem" }}>
              <i className="bi bi-info-circle" style={{ marginRight:"0.3rem" }} />
              Setting status to <strong>COMPLETED</strong> sends a notification automatically.
            </p>
            <div style={{ display:"flex", gap:"0.6rem", justifyContent:"flex-end", marginTop:"1rem" }}>
              <button type="button" className="tf-btn tf-btn-ghost" onClick={() => setEditTask(null)} disabled={submitting}>Cancel</button>
              <button type="submit" className="tf-btn tf-btn-primary" disabled={submitting}>
                {submitting ? <><span className="tf-spinner" />Saving…</> : <><i className="bi bi-check-lg" />Save Changes</>}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Chat Window — opens when user clicks Chat on a task */}
      {chatTask && (
        <ChatWindow
          taskId={chatTask.id}
          taskTitle={chatTask.title}
          onClose={() => setChatTask(null)}
        />
      )}
    </div>
  );
}

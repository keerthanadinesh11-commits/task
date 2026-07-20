/**
 * UsersPage.jsx
 *
 * Read endpoints (user-service):
 *   GET /users            -> all profiles (any role)
 *   GET /users/all-users  -> all users    (ADMIN only)
 *
 * Admin "Create User" goes through auth-service so the new user can log in
 * immediately:
 *   POST /auth/admin/users  { username, email, password, role }
 */
import React, { useState, useEffect, useCallback } from "react";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import { adminCreateUser } from "../services/authService";
import { getAllUsers, getAdminUsers, deleteUser } from "../services/userService";
import {
  isValidPassword,
  passwordChecks,
  PASSWORD_MESSAGE,
} from "../utils/passwordPolicy";

const ROLES = ["USER", "MANAGER", "SUPER_ADMIN"];

function Modal({ title, onClose, children }) {
  return (
    <div className="tf-modal-backdrop" onClick={onClose}>
      <div className="tf-modal" onClick={e => e.stopPropagation()}>
        <div className="tf-modal-header">
          <h3>{title}</h3>
          <button className="tf-modal-close" onClick={onClose} aria-label="Close">
            <i className="bi bi-x-lg" />
          </button>
        </div>
        <div className="tf-modal-body">{children}</div>
      </div>
    </div>
  );
}

function PasswordHint({ password }) {
  const c = passwordChecks(password);
  if (!password) return null;
  const items = [
    ["A-Z",      c.upper],
    ["a-z",      c.lower],
    ["0-9",      c.digit],
    ["special",  c.special],
    ["6+ chars", c.length],
  ];
  return (
    <div style={{ marginTop:"0.4rem", display:"flex", gap:"0.55rem", flexWrap:"wrap",
      fontSize:"0.72rem", color:"var(--tf-text-muted)" }}>
      {items.map(([label, ok]) => (
        <span key={label} style={{ color: ok ? "var(--tf-accent2)" : "inherit" }}>
          <i className={`bi bi-${ok ? "check" : "x"}`} style={{ marginRight:2 }} />{label}
        </span>
      ))}
    </div>
  );
}

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const role        = currentUser?.role || "";
  const isAdmin     = role === "ADMIN" || role === "SUPER_ADMIN";

  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const initialForm = { username:"", email:"", password:"", role:"USER" };
  const [form,       setForm]       = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [formError,  setFormError]  = useState("");

  const [deleteConfirm, setDeleteConfirm] = useState(null); // user object to delete
  const [deleting,      setDeleting]      = useState(false);
  const [deleteError,   setDeleteError]   = useState("");

  // Grouped-by-manager view — admin only; managers see an already-scoped flat list.
  const [grouped, setGrouped] = useState(true);
  const showGrouped = isAdmin && grouped;

  /**
   * Buckets users under their manager.
   * Returns { groups: [{ manager, members[] }], unassigned: [], others: [] }
   * - managers are matched to reports via email === managerEmail
   * - admins/super-admins are listed separately under "others"
   * - users with no managerEmail land in "unassigned"
   */
  const buildGroups = (list) => {
    const isMgr   = (r) => (r || "").toUpperCase() === "MANAGER";
    const isAdminRole = (r) => ["ADMIN", "SUPER_ADMIN"].includes((r || "").toUpperCase());

    const managers = list.filter(u => isMgr(u.role));
    const others   = list.filter(u => isAdminRole(u.role));

    const byEmail = new Map(managers.map(m => [(m.email || "").toLowerCase(), []]));
    const unassigned = [];

    list.forEach(u => {
      if (isMgr(u.role) || isAdminRole(u.role)) return;   // managers/admins aren't reports
      const key = (u.managerEmail || "").toLowerCase();
      if (key && byEmail.has(key)) byEmail.get(key).push(u);
      else unassigned.push(u);
    });

    const groups = managers.map(m => ({
      manager: m,
      members: byEmail.get((m.email || "").toLowerCase()) || [],
    }));

    return { groups, unassigned, others };
  };

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const data = isAdmin ? await getAdminUsers() : await getAllUsers();
      setUsers(data || []);
    } catch (e) {
      setError(e.response?.data?.message || e.response?.data?.error || "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => {
    setForm(initialForm);
    setFormError("");
    setShowCreate(true);
  };

  const closeCreate = () => {
    setShowCreate(false);
    setFormError("");
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!form.username.trim()) { setFormError("Username is required."); return; }
    if (form.username.trim().length < 3) { setFormError("Username must be at least 3 characters."); return; }
    if (!form.email.trim())    { setFormError("Email is required.");    return; }
    if (!/\S+@\S+\.\S+/.test(form.email.trim())) { setFormError("Invalid email format."); return; }
    if (!isValidPassword(form.password)) { setFormError(PASSWORD_MESSAGE); return; }

    setSubmitting(true);
    try {
      await adminCreateUser({
        username: form.username.trim(),
        email:    form.email.trim(),
        password: form.password,
        role:     form.role,
      });
      closeCreate();
      await load();
    } catch (e) {
      setFormError(e.response?.data?.message
        || e.response?.data?.error
        || "Failed to create user.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteUser(deleteConfirm.id);
      setUsers(prev => prev.filter(u => u.id !== deleteConfirm.id));
      setDeleteConfirm(null);
    } catch (e) {
      setDeleteError(e.response?.data?.message || e.response?.data?.error || "Failed to delete user.");
    } finally {
      setDeleting(false);
    }
  };

  /** Renders one user row. `indent` nests reports under their manager. */
  const renderRow = (u, label, indent = false) => (
    <tr key={u.id ?? `${u.username}-${label}`}>
      <td><span style={{ color:"var(--tf-text-muted)", fontSize:"0.82rem" }}>{label}</span></td>
      <td>
        <div style={{ display:"flex", alignItems:"center", gap:"0.55rem",
                      paddingLeft: indent ? "1.75rem" : 0 }}>
          {indent && (
            <i className="bi bi-arrow-return-right"
               style={{ color:"var(--tf-text-muted)", fontSize:"0.8rem" }} />
          )}
          <div className="tf-avatar">{(u.username || "?")[0].toUpperCase()}</div>
          <span style={{ fontWeight:600 }}>{u.username}</span>
          {u.email === currentUser?.email && (
            <span style={{ fontSize:"0.68rem", background:"rgba(99,120,255,0.15)",
              color:"var(--tf-accent)", borderRadius:20, padding:"0.1rem 0.5rem",
              fontWeight:600 }}>You</span>
          )}
        </div>
      </td>
      <td style={{ color:"var(--tf-text-muted)", fontSize:"0.85rem" }}>{u.email}</td>
      <td>
        <span className={`tf-nav-role-badge role-${(u.role || "user").toLowerCase()}`}>
          {u.role || "USER"}
        </span>
      </td>
      {isAdmin && (
        <td>
          {u.email !== currentUser?.email && (
            <button
              className="tf-btn tf-btn-danger"
              style={{ padding:"0.25rem 0.75rem", fontSize:"0.78rem" }}
              onClick={() => { setDeleteError(""); setDeleteConfirm(u); }}
              aria-label={`Delete ${u.username}`}
            >
              <i className="bi bi-trash" /> Delete
            </button>
          )}
        </td>
      )}
    </tr>
  );

  /** A full-width section divider row inside the table. */
  const sectionRow = (key, icon, text, sub) => (
    <tr key={key}>
      <td colSpan={isAdmin ? 5 : 4}
          style={{ background:"rgba(255,255,255,0.03)", padding:"0.55rem 0.9rem",
                   borderTop:"1px solid var(--tf-border)" }}>
        <span style={{ fontSize:"0.72rem", textTransform:"uppercase", letterSpacing:0.6,
                       color:"var(--tf-text-muted)", fontWeight:700 }}>
          <i className={`bi ${icon}`} style={{ marginRight:6 }} />{text}
        </span>
        {sub && (
          <span style={{ fontSize:"0.72rem", color:"var(--tf-text-muted)", marginLeft:8 }}>
            {sub}
          </span>
        )}
      </td>
    </tr>
  );

  return (
    <div className="tf-page">
      <Navbar />
      <main className="tf-main">

        <div className="tf-page-header">
          <div>
            <h1 className="tf-page-title"><i className="bi bi-people" /> Users</h1>
            <p className="tf-page-desc">
              {users.length} user{users.length !== 1 ? "s" : ""}
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            {isAdmin && (
              <button
                className="tf-btn"
                onClick={() => setGrouped(g => !g)}
                title={grouped ? "Show as a flat list" : "Group users under their manager"}
                style={{ padding: "0.45rem 0.9rem", fontSize: "0.85rem" }}>
                <i className={`bi ${grouped ? "bi-list-ul" : "bi-diagram-3"}`} style={{ marginRight: 6 }} />
                {grouped ? "Flat list" : "Group by manager"}
              </button>
            )}
            {isAdmin && (
              <button className="tf-btn tf-btn-primary" onClick={openCreate}>
                <i className="bi bi-person-plus" /> Create User
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="tf-alert tf-alert-error">
            <i className="bi bi-exclamation-circle" /><span>{error}</span>
          </div>
        )}

        {!isAdmin && (
          <div className="tf-alert tf-alert-info" style={{ marginBottom:"1rem" }}>
            <i className="bi bi-info-circle" />
            <span>Viewing all user profiles. Administrator role required to create users.</span>
          </div>
        )}

        {loading ? (
          <div className="tf-loading"><span className="tf-spinner large" /> Loading users…</div>
        ) : users.length === 0 ? (
          <div className="tf-empty">
            <i className="bi bi-people" />
            <p>No users found.</p>
          </div>
        ) : (
          <div className="tf-panel" style={{ padding:0, overflow:"hidden" }}>
            <div className="tf-table-wrap">
              <table className="tf-table">
                <thead>
                  <tr><th>#</th><th>Username</th><th>Email</th><th>Role</th>{isAdmin && <th>Actions</th>}</tr>
                </thead>
                <tbody>
                  {!showGrouped
                    ? users.map((u, i) => renderRow(u, i + 1))
                    : (() => {
                        const { groups, unassigned, others } = buildGroups(users);
                        const rows = [];

                        groups.forEach(g => {
                          rows.push(sectionRow(
                            `sec-${g.manager.id}`,
                            "bi-person-badge",
                            g.manager.username || g.manager.email,
                            `${g.members.length} report${g.members.length === 1 ? "" : "s"}`
                              + (g.manager.department ? ` · ${g.manager.department}` : "")
                          ));
                          rows.push(renderRow(g.manager, "—"));
                          g.members.forEach((m, i) => rows.push(renderRow(m, i + 1, true)));
                          if (g.members.length === 0) {
                            rows.push(
                              <tr key={`empty-${g.manager.id}`}>
                                <td colSpan={isAdmin ? 5 : 4}
                                    style={{ color:"var(--tf-text-muted)", fontSize:"0.82rem",
                                             padding:"0.5rem 0.9rem 0.5rem 3.4rem" }}>
                                  No users report to this manager yet.
                                </td>
                              </tr>
                            );
                          }
                        });

                        if (unassigned.length) {
                          rows.push(sectionRow("sec-unassigned", "bi-question-circle",
                            "Unassigned", `${unassigned.length} user${unassigned.length === 1 ? "" : "s"}`));
                          unassigned.forEach((u, i) => rows.push(renderRow(u, i + 1)));
                        }

                        if (others.length) {
                          rows.push(sectionRow("sec-admins", "bi-shield-lock", "Administrators"));
                          others.forEach((u, i) => rows.push(renderRow(u, i + 1)));
                        }

                        return rows;
                      })()}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {deleteConfirm && (
        <Modal title="Delete User" onClose={() => !deleting && setDeleteConfirm(null)}>
          <p style={{ marginBottom:"1rem" }}>
            Are you sure you want to delete <strong>{deleteConfirm.username}</strong>?
          </p>
          {deleteError && (
            <div className="tf-alert tf-alert-error" style={{ marginBottom:"1rem" }}>
              <i className="bi bi-exclamation-circle" /><span>{deleteError}</span>
            </div>
          )}
          <div style={{ display:"flex", gap:"0.6rem", justifyContent:"flex-end" }}>
            <button type="button" className="tf-btn tf-btn-ghost"
              onClick={() => setDeleteConfirm(null)} disabled={deleting}>Cancel</button>
            <button type="button" className="tf-btn tf-btn-danger"
              onClick={handleDeleteConfirmed} disabled={deleting}>
              {deleting ? <><span className="tf-spinner" />Deleting…</> : <><i className="bi bi-trash" />Delete</>}
            </button>
          </div>
        </Modal>
      )}

      {showCreate && (
        <Modal title="Create User" onClose={closeCreate}>
          <p style={{ fontSize:"0.82rem", color:"var(--tf-text-muted)", marginBottom:"1rem" }}>
            New users can sign in immediately with the credentials you provide.
          </p>
          {formError && (
            <div className="tf-alert tf-alert-error" style={{ marginBottom:"1rem" }}>
              <i className="bi bi-exclamation-circle" /><span>{formError}</span>
            </div>
          )}
          <form onSubmit={handleCreate}>
            <div className="tf-field">
              <label className="tf-label">Username *</label>
              <input className="tf-input" style={{ paddingLeft:"0.9rem" }} placeholder="johndoe"
                value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} disabled={submitting} />
            </div>
            <div className="tf-field">
              <label className="tf-label">Email *</label>
              <input className="tf-input" style={{ paddingLeft:"0.9rem" }} type="email" placeholder="john@example.com"
                value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} disabled={submitting} />
            </div>
            <div className="tf-field">
              <label className="tf-label">Password *</label>
              <input className="tf-input" style={{ paddingLeft:"0.9rem" }} type="password" placeholder="Aa1! at least 6 chars"
                value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} disabled={submitting} />
              <PasswordHint password={form.password} />
            </div>
            <div className="tf-field">
              <label className="tf-label">Role</label>
              <select className="tf-input tf-select" value={form.role}
                onChange={e => setForm(f => ({ ...f, role: e.target.value }))} disabled={submitting}>
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div style={{ display:"flex", gap:"0.6rem", justifyContent:"flex-end", marginTop:"1.25rem" }}>
              <button type="button" className="tf-btn tf-btn-ghost" onClick={closeCreate} disabled={submitting}>Cancel</button>
              <button type="submit" className="tf-btn tf-btn-primary" disabled={submitting}>
                {submitting ? <><span className="tf-spinner" />Creating…</> : <><i className="bi bi-person-plus" />Create</>}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

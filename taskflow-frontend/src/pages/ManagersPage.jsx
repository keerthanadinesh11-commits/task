/**
 * ManagersPage.jsx  (SUPER_ADMIN only)
 *
 * Approval queue and directory for manager accounts.
 *   GET /auth/managers?status=PENDING   -> pending queue
 *   GET /auth/managers                  -> all managers
 *   PUT /auth/managers/{id}/approve
 *   PUT /auth/managers/{id}/reject
 */
import React, { useState, useEffect, useCallback } from "react";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import { getManagers, approveManager, rejectManager } from "../services/authService";
import { getTeam } from "../services/userService";
import { departmentLabel } from "../utils/departments";
import { isSuperAdmin } from "../utils/roles";

const TABS = [
  { key: "PENDING",  label: "Pending",  icon: "bi-hourglass-split" },
  { key: "APPROVED", label: "Approved", icon: "bi-check-circle" },
  { key: "",         label: "All",      icon: "bi-people" },
];

function StatusBadge({ status }) {
  const map = {
    PENDING:  { color: "#f39c12", bg: "rgba(243,156,18,0.15)", label: "Pending" },
    APPROVED: { color: "#00b894", bg: "rgba(0,184,148,0.15)",  label: "Approved" },
    REJECTED: { color: "#e74c3c", bg: "rgba(231,76,60,0.15)",  label: "Rejected" },
  };
  const s = map[status] || map.PENDING;
  return (
    <span style={{ padding: "0.2rem 0.6rem", borderRadius: 999, fontSize: "0.72rem",
      fontWeight: 600, color: s.color, background: s.bg }}>
      {s.label}
    </span>
  );
}

export default function ManagersPage() {
  const { user } = useAuth();
  const allowed = isSuperAdmin(user?.role);

  const [tab,      setTab]     = useState("PENDING");
  const [managers, setManagers] = useState([]);
  const [loading,  setLoading] = useState(true);
  const [error,    setError]   = useState("");
  const [notice,   setNotice]  = useState("");
  const [busyId,   setBusyId]  = useState(null);

  const [expanded, setExpanded] = useState(null);   // manager id whose team is open
  const [teams,    setTeams]    = useState({});     // { [managerId]: UserProfileDto[] }
  const [teamBusy, setTeamBusy] = useState(null);

  const load = useCallback(async (status) => {
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const data = await getManagers(status);
      setManagers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("ManagersPage error:", err);
      const errorMsg = err.response?.data?.message || 
                      err.response?.data?.error ||
                      "Could not load managers. Please check your connection.";
      setError(errorMsg);
      setManagers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (allowed) {
      load(tab);
    }
  }, [tab, allowed, load]);

  const act = async (id, kind) => {
    setBusyId(id);
    setNotice("");
    setError("");
    try {
      if (kind === "approve") {
        await approveManager(id);
      } else {
        await rejectManager(id);
      }
      setNotice(kind === "approve"
        ? "Manager approved successfully."
        : "Manager rejected — the account has been deleted.");
      await load(tab);
    } catch (err) {
      console.error("Action error:", err);
      const errorMsg = err.response?.data?.message || `Could not ${kind} manager.`;
      setError(errorMsg);
    } finally {
      setBusyId(null);
    }
  };

  const toggleTeam = async (m) => {
    if (expanded === m.id) { setExpanded(null); return; }
    setExpanded(m.id);
    if (teams[m.id]) return;               // already cached
    setTeamBusy(m.id);
    try {
      const data = await getTeam(m.email);
      setTeams(prev => ({ ...prev, [m.id]: Array.isArray(data) ? data : [] }));
    } catch (err) {
      console.error("Team load error:", err);
      setTeams(prev => ({ ...prev, [m.id]: [] }));
    } finally {
      setTeamBusy(null);
    }
  };

  if (!allowed) {
    return (
      <>
        <Navbar />
        <div className="tf-page">
          <div className="tf-alert tf-alert-error">
            <i className="bi bi-shield-lock" />
            <span>Only a super administrator can view this page.</span>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="tf-page">
        <div className="tf-page-header">
          <div>
            <h1 className="tf-page-title"><i className="bi bi-person-badge" style={{ marginRight: 8 }} />Managers</h1>
            <p className="tf-page-desc" style={{ color: "var(--tf-text-muted)", fontSize: "0.95rem" }}>Approve or reject manager registrations and view the directory.</p>
          </div>
        </div>

        {notice && <div className="tf-alert tf-alert-success"><i className="bi bi-check-circle" /><span>{notice}</span></div>}
        {error  && <div className="tf-alert tf-alert-error"><i className="bi bi-exclamation-circle" /><span>{error}</span></div>}

        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", margin: "0.5rem 0 1rem" }}>
          {TABS.map(t => (
            <button key={t.key || "ALL"} className="tf-btn"
              onClick={() => setTab(t.key)}
              style={{
                padding: "0.4rem 0.9rem",
                border: "1px solid var(--tf-border)",
                background: tab === t.key ? "var(--tf-accent)" : "var(--tf-surface)",
                color: tab === t.key ? "#fff" : "var(--tf-text)",
                borderRadius: 8,
                cursor: "pointer",
                fontSize: "0.9rem",
                fontWeight: tab === t.key ? 600 : 400,
              }}>
              <i className={`bi ${t.icon}`} style={{ marginRight: 5 }} />{t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: "2rem", color: "var(--tf-text-muted)" }}>
            <span className="tf-spinner" /> Loading managers…
          </div>
        ) : managers.length === 0 ? (
          <div style={{ textAlign: "center", padding: "2.5rem", color: "var(--tf-text-muted)" }}>
            <i className="bi bi-inbox" style={{ fontSize: "2rem", display: "block", marginBottom: 8 }} />
            No managers {tab ? `in "${tab.toLowerCase()}" status` : ""} yet.
          </div>
        ) : (
          <div className="tf-table-wrap">
            <table className="tf-table">
              <thead>
                <tr>
                  <th style={{ color: "var(--tf-text)" }}>Username</th>
                  <th style={{ color: "var(--tf-text)" }}>Email</th>
                  <th style={{ color: "var(--tf-text)" }}>Department</th>
                  <th style={{ color: "var(--tf-text)" }}>Status</th>
                  <th style={{ textAlign: "right", color: "var(--tf-text)" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {managers.map(m => (
                  <React.Fragment key={m.id}>
                  <tr>
                    <td style={{ color: "var(--tf-text)" }}>
                      <button
                        onClick={() => toggleTeam(m)}
                        title="Show direct reports"
                        style={{ background: "transparent", border: "none", cursor: "pointer",
                                 color: "var(--tf-text-muted)", marginRight: 6, padding: 0 }}>
                        <i className={`bi ${expanded === m.id ? "bi-chevron-down" : "bi-chevron-right"}`} />
                      </button>
                      {m.username}
                    </td>
                    <td style={{ color: "var(--tf-text)" }}>{m.email}</td>
                    <td style={{ color: "var(--tf-text)" }}>{departmentLabel(m.department)}</td>
                    <td><StatusBadge status={m.status} /></td>
                    <td style={{ textAlign: "right" }}>
                      {m.status === "APPROVED" ? (
                        <span style={{ color: "var(--tf-text-muted)", fontSize: "0.8rem" }}>—</span>
                      ) : (
                        <div style={{ display: "inline-flex", gap: "0.4rem" }}>
                          {m.status !== "APPROVED" && (
                            <button className="tf-btn tf-btn-primary"
                              disabled={busyId === m.id}
                              onClick={() => act(m.id, "approve")}
                              style={{ padding: "0.35rem 0.7rem", fontSize: "0.8rem" }}>
                              {busyId === m.id ? <span className="tf-spinner" /> : <><i className="bi bi-check-lg" /> Approve</>}
                            </button>
                          )}
                          {m.status !== "REJECTED" && (
                            <button className="tf-btn"
                              disabled={busyId === m.id}
                              title="Permanently deletes this manager's account"
                              onClick={() => {
                                if (window.confirm(
                                  `Reject ${m.username || m.email}?\n\n`
                                  + `This permanently deletes the account. They would need to register again.`
                                )) act(m.id, "reject");
                              }}
                              style={{ padding: "0.35rem 0.7rem", fontSize: "0.8rem", border: "1px solid var(--tf-error)", color: "var(--tf-error)", background: "transparent" }}>
                              <i className="bi bi-x-lg" /> Reject
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                  {expanded === m.id && (
                    <tr>
                      <td colSpan={5} style={{ background: "rgba(255,255,255,0.02)", padding: "0.75rem 1rem" }}>
                        {teamBusy === m.id ? (
                          <span style={{ color: "var(--tf-text-muted)", fontSize: "0.85rem" }}>
                            <span className="tf-spinner" /> Loading team…
                          </span>
                        ) : (teams[m.id] || []).length === 0 ? (
                          <span style={{ color: "var(--tf-text-muted)", fontSize: "0.85rem" }}>
                            No users report to this manager yet.
                          </span>
                        ) : (
                          <div>
                            <div style={{ color: "var(--tf-text-muted)", fontSize: "0.78rem",
                                          textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>
                              Direct reports ({teams[m.id].length})
                            </div>
                            {teams[m.id].map(u => (
                              <div key={u.id} style={{ display: "flex", gap: "1rem", padding: "0.3rem 0",
                                                       color: "var(--tf-text)", fontSize: "0.88rem" }}>
                                <span style={{ minWidth: 160 }}>{u.username}</span>
                                <span style={{ color: "var(--tf-text-muted)" }}>{u.email}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

/**
 * NotificationsPage.jsx
 *
 *   GET /notifications      -> notifications visible to the caller
 *   GET /notifications/{id} -> single notification
 *
 * Notifications are created automatically by task-service when:
 *   - a task is assigned
 *   - a task is marked COMPLETED
 */
import React, { useState, useEffect, useCallback } from "react";
import Navbar from "../components/Navbar";
import { getAllNotifications } from "../services/notificationService";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      setNotifications(await getAllNotifications());
    } catch (e) {
      setError(e.response?.data?.message || e.response?.data?.error || "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const fmtDate = (d) => d ? new Date(d).toLocaleString() : "";

  return (
    <div className="tf-page">
      <Navbar />
      <main className="tf-main">

        <div className="tf-page-header">
          <div>
            <h1 className="tf-page-title"><i className="bi bi-bell" /> Notifications</h1>
            <p className="tf-page-desc">
              {notifications.length} notification{notifications.length !== 1 ? "s" : ""}
            </p>
          </div>
          <button className="tf-btn tf-btn-ghost" onClick={load} disabled={loading}>
            <i className={`bi bi-arrow-clockwise${loading ? " spin" : ""}`} /> Refresh
          </button>
        </div>

        <div className="tf-alert tf-alert-info" style={{ marginBottom:"1rem" }}>
          <i className="bi bi-info-circle" />
          <span>
            Notifications appear automatically when tasks are assigned or completed.
          </span>
        </div>

        {error && (
          <div className="tf-alert tf-alert-error">
            <i className="bi bi-exclamation-circle" /><span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="tf-loading"><span className="tf-spinner large" /> Loading notifications…</div>
        ) : notifications.length === 0 ? (
          <div className="tf-empty">
            <i className="bi bi-bell-slash" />
            <p>No notifications yet.</p>
          </div>
        ) : (
          <div style={{ display:"flex", flexDirection:"column", gap:"0.75rem" }}>
            {notifications.map(n => (
              <div className="tf-notif-card" key={n.id}>
                <div className="tf-notif-icon"><i className="bi bi-bell-fill" /></div>
                <div className="tf-notif-body">
                  <p className="tf-notif-message">{n.message}</p>
                  <div style={{ display:"flex", gap:"1rem", marginTop:"0.25rem", flexWrap:"wrap" }}>
                    <span style={{ fontSize:"0.74rem", color:"var(--tf-text-muted)" }}>
                      <i className="bi bi-person" style={{ marginRight:"0.25rem" }} />
                      {n.userId || "—"}
                    </span>
                    {n.timestamp && (
                      <span style={{ fontSize:"0.74rem", color:"var(--tf-text-muted)" }}>
                        <i className="bi bi-clock" style={{ marginRight:"0.25rem" }} />
                        {fmtDate(n.timestamp)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="tf-notif-dot" />
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

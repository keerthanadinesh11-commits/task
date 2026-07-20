/**
 * DashboardPage.jsx
 * Protected overview page — fetches live counts.
 */
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import { getAllTasks } from "../services/taskService";
import { getAllUsers } from "../services/userService";
import { getAllNotifications } from "../services/notificationService";

function StatCard({ icon, iconBg, iconColor, label, value, sub, to }) {
  const inner = (
    <div className="tf-stat-card">
      <div className="tf-stat-icon" style={{ background:iconBg }}>
        <i className={`bi ${icon}`} style={{ color:iconColor }} />
      </div>
      <span className="tf-stat-label">{label}</span>
      <span className="tf-stat-value">{value}</span>
      <span className="tf-stat-sub">{sub}</span>
    </div>
  );
  return to ? <Link to={to} style={{ textDecoration:"none" }}>{inner}</Link> : inner;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const role = user?.role || "";

  const [stats, setStats]     = useState({ tasks:"—", users:"—", notifications:"—" });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    Promise.allSettled([getAllTasks(), getAllUsers(), getAllNotifications()])
      .then(([t, u, n]) => {
        if (!alive) return;
        setStats({
          tasks:         t.status === "fulfilled" ? (t.value?.length ?? 0) : "—",
          users:         u.status === "fulfilled" ? (u.value?.length ?? 0) : "—",
          notifications: n.status === "fulfilled" ? (n.value?.length ?? 0) : "—",
        });
        setLoading(false);
      });
    return () => { alive = false; };
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="tf-page">
      <Navbar />
      <main className="tf-main">

        <section className="tf-hero">
          <p className="tf-hero-greeting"><span className="tf-dot" />{greeting}</p>
          <h1 className="tf-hero-title">Welcome back, <span>{user?.username}</span></h1>
          <p className="tf-hero-desc">
            Role: <strong style={{ color:"var(--tf-accent2)" }}>{role}</strong>.
          </p>
        </section>

        <div className="tf-stats-grid">
          <StatCard to="/tasks" icon="bi-kanban" iconBg="rgba(99,120,255,.15)" iconColor="var(--tf-accent)"
            label="Tasks" value={loading ? "…" : stats.tasks} sub="" />
          <StatCard to="/users" icon="bi-people" iconBg="rgba(0,212,170,.12)" iconColor="var(--tf-accent2)"
            label="Users" value={loading ? "…" : stats.users} sub="" />
          <StatCard to="/notifications" icon="bi-bell" iconBg="rgba(255,170,68,.12)" iconColor="var(--tf-warning)"
            label="Notifications" value={loading ? "…" : stats.notifications} sub="" />
          <StatCard icon="bi-shield-check" iconBg="rgba(99,120,255,.12)" iconColor="var(--tf-accent)"
            label="Auth Status" value="Active" sub={`Role: ${role}`} />
        </div>

        <div className="tf-panel">
          <h2 className="tf-panel-title"><i className="bi bi-lightning" /> Quick Actions</h2>
          <div style={{ display:"flex", flexWrap:"wrap", gap:"0.5rem" }}>
            <Link to="/tasks" className="tf-quick-btn"><i className="bi bi-kanban" />View Tasks</Link>
            {(role === "ADMIN" || role === "SUPER_ADMIN" || role === "MANAGER") && (
              <Link to="/tasks" className="tf-quick-btn accent"><i className="bi bi-plus-circle" />Create Task</Link>
            )}
            {(role === "ADMIN" || role === "SUPER_ADMIN") && (
              <Link to="/users" className="tf-quick-btn accent"><i className="bi bi-people" />Manage Users</Link>
            )}
            <Link to="/notifications" className="tf-quick-btn"><i className="bi bi-bell" />Notifications</Link>
          </div>
        </div>
      </main>
    </div>
  );
}

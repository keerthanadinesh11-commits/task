/**
 * RegisterChoicePage.jsx
 *
 * Shown when a visitor chooses to create an account. Offers two paths:
 *   - Register as Manager  -> /register/manager  (requires admin approval)
 *   - Register as User     -> /register/user     (active immediately)
 */
import React from "react";
import { Link, useNavigate } from "react-router-dom";

export default function RegisterChoicePage() {
  const navigate = useNavigate();

  const Card = ({ icon, title, desc, note, onClick, accent }) => (
    <button
      type="button"
      onClick={onClick}
      className="tf-btn"
      style={{
        display: "flex", flexDirection: "column", alignItems: "flex-start",
        gap: "0.4rem", textAlign: "left", padding: "1.1rem 1.2rem",
        width: "100%", border: "1px solid var(--tf-border)",
        background: "var(--tf-surface)", borderRadius: 12, cursor: "pointer",
      }}
    >
      <span style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontSize: "1.02rem",
                     fontWeight: 600, color: "var(--tf-text)" }}>
        <span style={{
          width: 34, height: 34, borderRadius: 9, display: "grid", placeItems: "center",
          background: accent, color: "#fff", fontSize: "1rem",
        }}>
          <i className={`bi ${icon}`} />
        </span>
        {title}
      </span>
      <span style={{ fontSize: "0.85rem", color: "var(--tf-text-muted)" }}>{desc}</span>
      {note && (
        <span style={{ fontSize: "0.75rem", color: "var(--tf-text-muted)", fontStyle: "italic" }}>
          <i className="bi bi-info-circle" style={{ marginRight: 4 }} />{note}
        </span>
      )}
    </button>
  );

  return (
    <div className="tf-auth-wrapper">
      <div className="tf-auth-card" style={{ maxWidth: 480 }}>
        <div className="tf-brand" style={{ marginBottom: "0.25rem" }}>
          <div className="tf-brand-icon"><i className="bi bi-diagram-3-fill" /></div>
          <p className="tf-brand-name">Task<span>Flow</span></p>
        </div>
        <p className="tf-card-sub">How would you like to register?</p>

        <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem", marginTop: "0.5rem" }}>
          <Card
            icon="bi-person-badge"
            title="Register as Manager"
            desc="Lead a department and manage its users and tasks."
            note="Requires administrator approval before you can log in."
            accent="var(--tf-accent, #6c5ce7)"
            onClick={() => navigate("/register/manager")}
          />
          <Card
            icon="bi-person"
            title="Register as User"
            desc="Join a department and work on assigned tasks."
            note="Your account is active right away."
            accent="var(--tf-accent2, #00b894)"
            onClick={() => navigate("/register/user")}
          />
        </div>

        <div className="tf-divider">or</div>
        <p className="tf-auth-switch">
          Already have an account? <Link to="/login" className="tf-link">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

/**
 * RegisterPage.jsx
 * POST /auth/register -> { username, email, password, role, department }
 *
 * Rendered in two variants selected by the `variant` prop:
 *   - "manager": creates a MANAGER account (PENDING until admin approval)
 *   - "user"   : creates a USER account (active immediately)
 *
 * Both variants pick a department from a fixed list. For USERs the department
 * determines which approved manager they are auto-assigned to.
 *
 * Password policy: uppercase + lowercase + digit + special char, min 6 chars.
 */
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { register } from "../services/authService";
import { DEPARTMENTS } from "../utils/departments";
import { isValidPassword, passwordChecks, PASSWORD_MESSAGE } from "../utils/passwordPolicy";

function StrengthBar({ password }) {
  const has = passwordChecks(password);
  const score = Object.values(has).filter(Boolean).length;
  const colors = ["", "#ff5572", "#ffaa44", "#ffaa44", "#ffaa44", "#00d4aa"];
  const labels = ["", "Very weak", "Weak", "Fair", "Good", "Strong"];
  if (!password) return null;
  return (
    <div style={{ marginTop:"0.4rem" }}>
      <div style={{ display:"flex", gap:"3px", marginBottom:"0.3rem" }}>
        {[1,2,3,4,5].map(i => (
          <div key={i} style={{
            flex:1, height:3, borderRadius:2,
            background: i <= score ? colors[score] : "rgba(255,255,255,0.08)",
            transition:"background 0.2s"
          }} />
        ))}
      </div>
      <div style={{ display:"flex", justifyContent:"space-between", fontSize:"0.72rem", color:"var(--tf-text-muted)" }}>
        <span style={{ display:"flex", gap:"0.55rem", flexWrap:"wrap" }}>
          {[
            ["A-Z",      has.upper],
            ["a-z",      has.lower],
            ["0-9",      has.digit],
            ["special",  has.special],
            ["6+ chars", has.length],
          ].map(([l, ok]) => (
            <span key={l} style={{ color: ok ? "var(--tf-accent2)" : "inherit" }}>
              <i className={`bi bi-${ok ? "check" : "x"}`} style={{ marginRight:2 }} />{l}
            </span>
          ))}
        </span>
        <span style={{ color: colors[score] }}>{labels[score]}</span>
      </div>
    </div>
  );
}

export default function RegisterPage({ variant = "user" }) {
  const navigate = useNavigate();
  const isManager = variant === "manager";
  const role = isManager ? "MANAGER" : "USER";

  const [form, setForm] = useState({ username:"", email:"", password:"", confirm:"", department:"" });
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");
  const [success,  setSuccess]  = useState("");
  const [showPass, setShowPass] = useState(false);

  const set = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");
    const { username, email, password, confirm, department } = form;

    if (!username.trim() || !email.trim() || !password || !confirm) {
      setError("All fields are required.");
      return;
    }
    if (username.trim().length < 3) {
      setError("Username must be at least 3 characters.");
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!department) {
      setError("Please select a department.");
      return;
    }
    if (!isValidPassword(password)) {
      setError(PASSWORD_MESSAGE);
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const msg = await register(username.trim(), email.trim(), password, role, department);
      setSuccess(msg);
      setTimeout(() => navigate("/login"), isManager ? 3500 : 2000);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        (err.response?.status === 409 ? "Username or email already exists." :
         err.response?.status === 400 ? "Invalid input. Check all fields." :
         err.message === "Network Error" ? "Cannot reach the server. Please try again later." :
         "Registration failed. Please try again.");
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const disabled = loading || !!success;

  const accent   = isManager ? "var(--tf-accent, #6c5ce7)" : "var(--tf-accent2, #00b894)";
  const heading  = isManager ? "Register as Manager" : "Register as User";
  const deptHint = isManager
    ? "The department you will manage."
    : "You'll be assigned to this department's manager.";

  return (
    <div className="tf-auth-wrapper">
      <div className="tf-auth-card" style={{ maxWidth:480 }}>

        <div className="tf-brand" style={{ marginBottom:"0.25rem" }}>
          <div className="tf-brand-icon"><i className="bi bi-diagram-3-fill" /></div>
          <p className="tf-brand-name">Task<span>Flow</span></p>
        </div>
        <p className="tf-card-sub">
          <i className={`bi ${isManager ? "bi-person-badge" : "bi-person"}`} style={{ marginRight: 6, color: accent }} />
          {heading}
        </p>

        {isManager && !success && (
          <div className="tf-alert" style={{ background:"rgba(108,92,231,0.12)", color:"var(--tf-text)" }}>
            <i className="bi bi-info-circle" />
            <span>Manager accounts need administrator approval before first login.</span>
          </div>
        )}

        {error   && <div className="tf-alert tf-alert-error"><i className="bi bi-exclamation-circle" /><span>{error}</span></div>}
        {success && <div className="tf-alert tf-alert-success"><i className="bi bi-check-circle" /><span>{success}</span></div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="tf-field">
            <label className="tf-label">Username</label>
            <div className="tf-input-wrap">
              <input className="tf-input" type="text" placeholder="johndoe"
                value={form.username} onChange={set("username")} autoFocus autoComplete="username" disabled={disabled} />
              <i className="bi bi-person tf-icon-left" />
            </div>
          </div>

          <div className="tf-field">
            <label className="tf-label">Email Address</label>
            <div className="tf-input-wrap">
              <input className="tf-input" type="email" placeholder="you@example.com"
                value={form.email} onChange={set("email")} autoComplete="email" disabled={disabled} />
              <i className="bi bi-envelope tf-icon-left" />
            </div>
          </div>

          <div className="tf-field">
            <label className="tf-label">Department</label>
            <div className="tf-input-wrap">
              <select className="tf-input" value={form.department} onChange={set("department")}
                disabled={disabled} style={{ paddingLeft: "2.6rem" }}>
                <option value="">Select a department…</option>
                {DEPARTMENTS.map(d => (
                  <option key={d.value} value={d.value}>{d.label}</option>
                ))}
              </select>
              <i className="bi bi-building tf-icon-left" />
            </div>
            <span style={{ fontSize: "0.72rem", color: "var(--tf-text-muted)" }}>{deptHint}</span>
          </div>

          <div className="tf-field">
            <label className="tf-label">Password</label>
            <div className="tf-input-wrap">
              <input className="tf-input" type={showPass ? "text" : "password"}
                placeholder="Aa1! at least 6 chars"
                style={{ paddingRight:"2.8rem" }}
                value={form.password} onChange={set("password")} autoComplete="new-password" disabled={disabled} />
              <i className="bi bi-lock tf-icon-left" />
              <button type="button" className="tf-eye-btn" onClick={() => setShowPass(p => !p)} tabIndex={-1}>
                <i className={`bi bi-eye${showPass ? "-slash" : ""}`} />
              </button>
            </div>
            <StrengthBar password={form.password} />
          </div>

          <div className="tf-field">
            <label className="tf-label">Confirm Password</label>
            <div className="tf-input-wrap">
              <input className="tf-input" type={showPass ? "text" : "password"} placeholder="Re-enter password"
                value={form.confirm} onChange={set("confirm")} autoComplete="new-password" disabled={disabled} />
              <i className={`bi tf-icon-left ${form.confirm ? (form.password === form.confirm ? "bi-check-circle" : "bi-x-circle") : "bi-shield-lock"}`}
                style={{ color: form.confirm ? (form.password === form.confirm ? "var(--tf-accent2)" : "var(--tf-error)") : undefined }} />
            </div>
          </div>

          <button type="submit" className="tf-btn tf-btn-primary" disabled={disabled} style={{ marginTop:"0.5rem" }}>
            {loading ? <><span className="tf-spinner" />Creating account…</> : <><i className="bi bi-person-plus" />Create Account</>}
          </button>
        </form>

        <div className="tf-divider">or</div>
        <p className="tf-auth-switch">
          <Link to="/register" className="tf-link"><i className="bi bi-arrow-left" style={{ marginRight: 4 }} />Choose a different account type</Link>
        </p>
        <p className="tf-auth-switch">
          Already have an account? <Link to="/login" className="tf-link">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

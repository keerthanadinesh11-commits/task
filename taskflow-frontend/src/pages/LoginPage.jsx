/**
 * LoginPage.jsx
 * POST /auth/login -> { email, password }
 * Response: { token, username, role }
 */
import React, { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { login } from "../services/authService";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const intended  = location.state?.from?.pathname || "/dashboard";
  const { loginCtx } = useAuth();

  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password.trim()) {
      setError("Email and password are required.");
      return;
    }

    setLoading(true);
    try {
      const data = await login(email.trim(), password);
      // Update context state (login() already saved to localStorage)
      loginCtx(data.token, { username: data.username, role: data.role, email: email.trim() });
      navigate(intended, { replace: true });
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        (err.response?.status === 401  ? "Incorrect email or password." :
         err.message === "Network Error" ? "Cannot reach the server. Please try again later." :
         "Login failed. Please try again.");
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tf-auth-wrapper">
      <div className="tf-auth-card">

        <div className="tf-brand" style={{ marginBottom:"0.25rem" }}>
          <div className="tf-brand-icon"><i className="bi bi-diagram-3-fill" /></div>
          <p className="tf-brand-name">Task<span>Flow</span></p>
        </div>
        <p className="tf-card-sub">Sign in to your account</p>

        {error && (
          <div className="tf-alert tf-alert-error">
            <i className="bi bi-exclamation-circle" /><span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="tf-field">
            <label className="tf-label">Email Address</label>
            <div className="tf-input-wrap">
              <input className="tf-input" type="email" placeholder="you@example.com"
                value={email} onChange={e => setEmail(e.target.value)}
                autoFocus autoComplete="email" disabled={loading} />
              <i className="bi bi-envelope tf-icon-left" />
            </div>
          </div>

          <div className="tf-field">
            <label className="tf-label">Password</label>
            <div className="tf-input-wrap">
              <input className="tf-input" type={showPass ? "text" : "password"}
                placeholder="Enter your password" style={{ paddingRight:"2.8rem" }}
                value={password} onChange={e => setPassword(e.target.value)}
                autoComplete="current-password" disabled={loading} />
              <i className="bi bi-lock tf-icon-left" />
              <button type="button" className="tf-eye-btn"
                onClick={() => setShowPass(p => !p)} tabIndex={-1}
                aria-label={showPass ? "Hide password" : "Show password"}>
                <i className={`bi bi-eye${showPass ? "-slash" : ""}`} />
              </button>
            </div>
          </div>

          <button type="submit" className="tf-btn tf-btn-primary" disabled={loading} style={{ marginTop:"0.5rem" }}>
            {loading ? <><span className="tf-spinner" />Authenticating…</> : <><i className="bi bi-box-arrow-in-right" />Sign In</>}
          </button>
        </form>

        <div className="tf-divider">or</div>
        <p className="tf-auth-switch">
          <Link to="/forgot-password" className="tf-link">Forgot Password?</Link>
        </p>
        <p className="tf-auth-switch">
          Don't have an account? <Link to="/register" className="tf-link">Create one</Link>
        </p>
      </div>
    </div>
  );
}

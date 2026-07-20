/**
 * ForgotPasswordPage.jsx
 * Step 1 of the forgot-password flow: user enters their email address.
 * On success, navigates to /verify-otp passing the email in location state.
 */
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { forgotPassword } from "../services/authService";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();

  const [email,   setEmail]   = useState("");
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");
  const [info,    setInfo]    = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");

    if (!email.trim()) {
      setError("Email address is required.");
      return;
    }

    setLoading(true);
    try {
      await forgotPassword(email.trim());
      setInfo("OTP sent! Please check your email inbox and enter the 6-digit code.");
      navigate("/verify-otp", { state: { email: email.trim() } });
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        (err.message === "Network Error"
          ? "Cannot reach the server. Please try again later."
          : "Failed to generate OTP. Please try again.");
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tf-auth-wrapper">
      <div className="tf-auth-card">

        <div className="tf-brand" style={{ marginBottom: "0.25rem" }}>
          <div className="tf-brand-icon"><i className="bi bi-diagram-3-fill" /></div>
          <p className="tf-brand-name">Task<span>Flow</span></p>
        </div>
        <p className="tf-card-sub">Reset your password</p>

        {error && (
          <div className="tf-alert tf-alert-error">
            <i className="bi bi-exclamation-circle" /><span>{error}</span>
          </div>
        )}
        {info && (
          <div className="tf-alert tf-alert-success">
            <i className="bi bi-info-circle" /><span>{info}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="tf-field">
            <label className="tf-label">Email Address</label>
            <div className="tf-input-wrap">
              <input
                className="tf-input"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoFocus
                autoComplete="email"
                disabled={loading}
              />
              <i className="bi bi-envelope tf-icon-left" />
            </div>
          </div>

          <button
            type="submit"
            className="tf-btn tf-btn-primary"
            disabled={loading}
            style={{ marginTop: "0.5rem" }}
          >
            {loading
              ? <><span className="tf-spinner" />Sending OTP…</>
              : <><i className="bi bi-send" />Send OTP</>}
          </button>
        </form>

        <div className="tf-divider">or</div>
        <p className="tf-auth-switch">
          Remembered your password? <Link to="/login" className="tf-link">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

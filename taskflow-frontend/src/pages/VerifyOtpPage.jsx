/**
 * VerifyOtpPage.jsx
 * Step 2 of the forgot-password flow: user enters the 6-digit OTP.
 * On success, navigates to /reset-password passing email + otp in location state.
 */
import React, { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { verifyOtp } from "../services/authService";

export default function VerifyOtpPage() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const emailFromState = location.state?.email || "";

  const [email,   setEmail]   = useState(emailFromState);
  const [otp,     setOtp]     = useState("");
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim()) { setError("Email address is required."); return; }
    if (!otp.trim())   { setError("OTP is required.");           return; }
    if (otp.trim().length !== 6) { setError("OTP must be 6 digits."); return; }

    setLoading(true);
    try {
      await verifyOtp(email.trim(), otp.trim());
      navigate("/reset-password", { state: { email: email.trim(), otp: otp.trim() } });
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        (err.message === "Network Error"
          ? "Cannot reach the server. Please try again later."
          : "OTP verification failed. Please try again.");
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
        <p className="tf-card-sub">Enter the OTP</p>
        <p style={{ fontSize: "0.85rem", color: "var(--tf-text-muted)", marginBottom: "1rem", textAlign: "center" }}>
          A 6-digit OTP has been sent to your email address. Please check your inbox.
        </p>

        {error && (
          <div className="tf-alert tf-alert-error">
            <i className="bi bi-exclamation-circle" /><span>{error}</span>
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
                autoComplete="email"
                disabled={loading}
              />
              <i className="bi bi-envelope tf-icon-left" />
            </div>
          </div>

          <div className="tf-field">
            <label className="tf-label">One-Time Password</label>
            <div className="tf-input-wrap">
              <input
                className="tf-input"
                type="text"
                placeholder="6-digit OTP"
                value={otp}
                onChange={e => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                autoFocus
                maxLength={6}
                disabled={loading}
                style={{ letterSpacing: "0.3em", textAlign: "center" }}
              />
              <i className="bi bi-shield-lock tf-icon-left" />
            </div>
          </div>

          <button
            type="submit"
            className="tf-btn tf-btn-primary"
            disabled={loading}
            style={{ marginTop: "0.5rem" }}
          >
            {loading
              ? <><span className="tf-spinner" />Verifying…</>
              : <><i className="bi bi-check2-circle" />Verify OTP</>}
          </button>
        </form>

        <div className="tf-divider">or</div>
        <p className="tf-auth-switch">
          <Link to="/forgot-password" className="tf-link">Request a new OTP</Link>
        </p>
      </div>
    </div>
  );
}

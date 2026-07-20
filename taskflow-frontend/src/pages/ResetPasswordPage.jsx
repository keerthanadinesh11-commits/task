/**
 * ResetPasswordPage.jsx
 * Step 3 of the forgot-password flow: user chooses a new password.
 * Expects { email, otp } in location state (set by VerifyOtpPage).
 * On success, navigates to /login.
 */
import React, { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { resetPassword } from "../services/authService";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const email    = location.state?.email || "";
  const otp      = location.state?.otp   || "";

  const [newPassword,    setNewPassword]    = useState("");
  const [confirmPassword,setConfirmPassword]= useState("");
  const [showPass,       setShowPass]       = useState(false);
  const [loading,        setLoading]        = useState(false);
  const [error,          setError]          = useState("");
  const [success,        setSuccess]        = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!newPassword)                             { setError("New password is required."); return; }
    if (newPassword !== confirmPassword)          { setError("Passwords do not match.");   return; }
    if (!email || !otp)                           {
      setError("Session expired. Please start over.");
      return;
    }

    setLoading(true);
    try {
      await resetPassword(email, otp, newPassword);
      setSuccess("Password reset successfully! Redirecting to login…");
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        (err.message === "Network Error"
          ? "Cannot reach the server. Please try again later."
          : "Failed to reset password. Please try again.");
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
        <p className="tf-card-sub">Choose a new password</p>

        {error && (
          <div className="tf-alert tf-alert-error">
            <i className="bi bi-exclamation-circle" /><span>{error}</span>
          </div>
        )}
        {success && (
          <div className="tf-alert tf-alert-success">
            <i className="bi bi-check-circle" /><span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="tf-field">
            <label className="tf-label">New Password</label>
            <div className="tf-input-wrap">
              <input
                className="tf-input"
                type={showPass ? "text" : "password"}
                placeholder="Min 6 chars, upper, lower, digit, special"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                autoFocus
                autoComplete="new-password"
                disabled={loading}
                style={{ paddingRight: "2.8rem" }}
              />
              <i className="bi bi-lock tf-icon-left" />
              <button
                type="button"
                className="tf-eye-btn"
                onClick={() => setShowPass(p => !p)}
                tabIndex={-1}
                aria-label={showPass ? "Hide password" : "Show password"}
              >
                <i className={`bi bi-eye${showPass ? "-slash" : ""}`} />
              </button>
            </div>
          </div>

          <div className="tf-field">
            <label className="tf-label">Confirm New Password</label>
            <div className="tf-input-wrap">
              <input
                className="tf-input"
                type={showPass ? "text" : "password"}
                placeholder="Repeat your new password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                disabled={loading}
                style={{ paddingRight: "2.8rem" }}
              />
              <i className="bi bi-lock-fill tf-icon-left" />
            </div>
          </div>

          <button
            type="submit"
            className="tf-btn tf-btn-primary"
            disabled={loading || Boolean(success)}
            style={{ marginTop: "0.5rem" }}
          >
            {loading
              ? <><span className="tf-spinner" />Resetting…</>
              : <><i className="bi bi-arrow-repeat" />Reset Password</>}
          </button>
        </form>

        <div className="tf-divider">or</div>
        <p className="tf-auth-switch">
          <Link to="/login" className="tf-link">Back to Sign In</Link>
        </p>
      </div>
    </div>
  );
}

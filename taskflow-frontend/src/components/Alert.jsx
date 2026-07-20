/**
 * Alert.jsx — Reusable alert message component.
 *
 * Props:
 *   type      {string} — "error" | "success" | "warning" | "info"
 *   message   {string} — the alert text
 *   onClose   {func}   — optional close button callback
 */
import React from "react";

const ALERT_ICONS = {
  error:   "bi-exclamation-circle",
  success: "bi-check-circle",
  warning: "bi-exclamation-triangle",
  info:    "bi-info-circle",
};

function Alert({ type = "error", message, onClose }) {
  if (!message) return null;

  return (
    <div className={`tf-alert tf-alert-${type}`} role="alert">
      <i className={`bi ${ALERT_ICONS[type] || ALERT_ICONS.error}`} />
      <span>{message}</span>
      {onClose && (
        <button
          onClick={onClose}
          style={{
            marginLeft: "auto",
            background: "none",
            border: "none",
            color: "inherit",
            cursor: "pointer",
            padding: "0 0.25rem",
          }}
          aria-label="Dismiss"
        >
          <i className="bi bi-x" />
        </button>
      )}
    </div>
  );
}

export default Alert;

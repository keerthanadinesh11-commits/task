/**
 * FormField.jsx — Reusable form field with label and optional error.
 *
 * Props:
 *   label       {string}   — field label text
 *   error       {string}   — validation error message (shown in red)
 *   required    {bool}     — shows * after label
 *   hint        {string}   — optional hint text below input
 *   children    {node}     — the input/select/textarea element
 */
import React from "react";

function FormField({ label, error, required, hint, children }) {
  return (
    <div className="tf-field">
      {label && (
        <label className="tf-label">
          {label}
          {required && (
            <span style={{ color: "var(--tf-error)", marginLeft: "2px" }}>*</span>
          )}
        </label>
      )}
      {children}
      {hint && !error && (
        <p style={{ fontSize: "0.75rem", color: "var(--tf-text-muted)", marginTop: "0.25rem" }}>
          {hint}
        </p>
      )}
      {error && (
        <p style={{ fontSize: "0.75rem", color: "var(--tf-error)", marginTop: "0.25rem" }}>
          <i className="bi bi-exclamation-circle" style={{ marginRight: "0.25rem" }} />
          {error}
        </p>
      )}
    </div>
  );
}

export default FormField;

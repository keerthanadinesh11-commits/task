/**
 * Button.jsx — Reusable button component.
 *
 * Props:
 *   variant   {string}  — "primary" | "secondary" | "ghost" | "danger"
 *   loading   {bool}    — shows spinner when true
 *   loadingText {string} — text shown while loading
 *   icon      {string}  — Bootstrap icon class e.g. "bi-plus-lg"
 *   children  {node}    — button label
 *   ...rest             — any native button props (onClick, disabled, type, etc.)
 */
import React from "react";

function Button({
  variant = "primary",
  loading = false,
  loadingText = "Loading…",
  icon,
  children,
  disabled,
  ...rest
}) {
  const cls = `tf-btn tf-btn-${variant}`;

  return (
    <button
      className={cls}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? (
        <>
          <span className="tf-spinner" />
          {loadingText}
        </>
      ) : (
        <>
          {icon && <i className={`bi ${icon}`} />}
          {children}
        </>
      )}
    </button>
  );
}

export default Button;

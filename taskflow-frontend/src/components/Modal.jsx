/**
 * Modal.jsx — Reusable modal dialog component.
 *
 * Props:
 *   title    {string}   — header text
 *   onClose  {func}     — called when backdrop or X clicked
 *   children {node}     — modal body content
 *   size     {string}   — "sm" | "md" (default) | "lg"
 */
import React, { useEffect } from "react";

function Modal({ title, onClose, children, size = "md" }) {
  // Close on Escape key
  useEffect(() => {
    const handleKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const maxWidth = size === "sm" ? "380px" : size === "lg" ? "700px" : "520px";

  return (
    <div className="tf-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="tf-modal"
        style={{ maxWidth }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tf-modal-header">
          <h3>{title}</h3>
          <button
            className="tf-modal-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>
        <div className="tf-modal-body">{children}</div>
      </div>
    </div>
  );
}

export default Modal;

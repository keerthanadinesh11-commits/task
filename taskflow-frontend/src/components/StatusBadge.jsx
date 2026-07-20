/**
 * StatusBadge.jsx — Reusable task status badge.
 *
 * Props:
 *   status {string} — "PENDING" | "ASSIGNED" | "IN_PROGRESS" | "COMPLETED"
 */
import React from "react";

const STATUS_STYLE = {
  PENDING:     { bg: "rgba(136,153,187,0.12)", color: "#8899bb",          icon: "bi-hourglass"       },
  ASSIGNED:    { bg: "rgba(99,120,255,0.15)",  color: "var(--tf-accent)", icon: "bi-person-check"    },
  IN_PROGRESS: { bg: "rgba(255,170,68,0.15)",  color: "var(--tf-warning)", icon: "bi-arrow-clockwise" },
  COMPLETED:   { bg: "rgba(0,212,170,0.15)",   color: "var(--tf-accent2)", icon: "bi-check-circle"   },
};

function StatusBadge({ status }) {
  const s = STATUS_STYLE[status] || STATUS_STYLE.PENDING;
  return (
    <span style={{
      background: s.bg,
      color: s.color,
      padding: "0.2rem 0.65rem",
      borderRadius: 20,
      fontSize: "0.72rem",
      fontWeight: 600,
      display: "inline-flex",
      alignItems: "center",
      gap: "0.3rem",
      letterSpacing: "0.03em",
      whiteSpace: "nowrap",
    }}>
      <i className={`bi ${s.icon}`} />
      {status}
    </span>
  );
}

export default StatusBadge;

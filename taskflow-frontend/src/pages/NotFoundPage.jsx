import React from "react";
import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="tf-404">
      <div className="tf-404-code">404</div>
      <h2 className="tf-404-title">Page Not Found</h2>
      <p className="tf-404-desc">The page you're looking for doesn't exist.</p>
      <Link to="/dashboard" className="tf-btn tf-btn-primary" style={{ width:"auto" }}>
        <i className="bi bi-house" /> Back to Dashboard
      </Link>
    </div>
  );
}

import React from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ProfileDropdown from "./ProfileDropdown";

const NAV_LINKS = [
  { to: "/dashboard",     label: "Dashboard",     icon: "bi-grid-1x2",    roles: ["SUPER_ADMIN","ADMIN","MANAGER","USER"] },
  { to: "/tasks",         label: "Tasks",         icon: "bi-kanban",      roles: ["SUPER_ADMIN","ADMIN","MANAGER","USER"] },
  { to: "/managers",      label: "Managers",      icon: "bi-person-badge", roles: ["SUPER_ADMIN","ADMIN"] },
  { to: "/users",         label: "Users",         icon: "bi-people",      roles: ["SUPER_ADMIN","ADMIN","MANAGER","USER"] },
  { to: "/notifications", label: "Notifications", icon: "bi-bell",        roles: ["SUPER_ADMIN","ADMIN","MANAGER","USER"] },
];

function Navbar() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { user, logoutCtx } = useAuth();
  const role = user?.role || "";

  const handleLogout = () => { logoutCtx(); navigate("/login", { replace: true }); };
  const visibleLinks = NAV_LINKS.filter(l => l.roles.includes(role));

  return (
    <>
      <nav className="tf-navbar">
        <div className="tf-navbar-inner">
          {/* Brand */}
          <Link to="/dashboard" className="tf-nav-brand">
            <div className="tf-brand-icon" style={{ width: 30, height: 30, fontSize: "0.85rem" }}>
              <i className="bi bi-diagram-3-fill" />
            </div>
            <span className="tf-nav-title">Task<span>Flow</span></span>
          </Link>

          {/* Nav links */}
          <div className="tf-nav-links">
            {visibleLinks.map(link => (
              <Link key={link.to} to={link.to}
                className={`tf-nav-link${location.pathname === link.to ? " active" : ""}`}>
                <i className={`bi ${link.icon}`} />
                <span>{link.label}</span>
              </Link>
            ))}
          </div>

          {/* Right side — profile dropdown replaces old badge+logout */}
          <div className="tf-nav-right">
            <span className="tf-nav-badge">
              <i className="bi bi-person-circle" style={{ marginRight: "0.3rem" }} />
              {user?.username || "User"}
            </span>
            <span className={`tf-nav-role-badge role-${role.toLowerCase()}`}>{role}</span>
            {/* Profile Dropdown Avatar */}
            <ProfileDropdown />
          </div>
        </div>
      </nav>

      {/* Mobile Bottom Navigation */}
      <nav className="tf-mobile-nav">
        {visibleLinks.map(link => (
          <Link key={link.to} to={link.to}
            className={location.pathname === link.to ? "active" : ""}>
            <i className={`bi ${link.icon}`} />
            <span>{link.label}</span>
          </Link>
        ))}
        <button onClick={handleLogout}
          style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center",
            gap: "2px", fontSize: "0.65rem", color: "var(--tf-text-muted)", background: "none",
            border: "none", cursor: "pointer", padding: "0.3rem 0" }}>
          <i className="bi bi-box-arrow-right" style={{ fontSize: "1.1rem" }} />
          Logout
        </button>
      </nav>
    </>
  );
}

export default Navbar;

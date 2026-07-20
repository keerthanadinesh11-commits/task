import React, { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { getProfile, getPhotoUrl } from "../services/profileService";

/* ── Avatar ─────────────────────────────────────────────────────────────── */
function Avatar({ username, photoUrl, size = 36 }) {
  const colors = ["#6378ff","#00d4aa","#ff9a5c","#ff5572","#a855f7"];
  const color  = colors[(username?.charCodeAt(0) || 0) % colors.length];
  if (photoUrl) return (
    <img src={photoUrl} alt="avatar"
      style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover",
        border: "2px solid var(--tf-border)" }} />
  );
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: `linear-gradient(135deg, ${color}, ${color}99)`,
      display: "flex", alignItems: "center", justifyContent: "center",
      color: "#fff", fontWeight: 700, fontSize: size * 0.4, flexShrink: 0,
      border: "2px solid var(--tf-border)",
    }}>
      {(username || "?")[0].toUpperCase()}
    </div>
  );
}

/* ── ProfileDropdown ─────────────────────────────────────────────────────── */
export default function ProfileDropdown() {
  const { user, logoutCtx }  = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [open, setOpen]     = useState(false);
  const [profile, setProfile] = useState(null);
  const dropRef = useRef(null);

  // Close on outside click
  useEffect(() => {
    const h = (e) => { if (dropRef.current && !dropRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const loadProfile = useCallback(async () => {
    try { const data = await getProfile(); setProfile(data); } catch { /* ignore */ }
  }, []);

  const photoUrl = profile?.profileImage ? getPhotoUrl(profile.profileImage) : null;

  const go = (tab) => {
    setOpen(false);
    navigate(`/profile?tab=${tab}`);
  };

  const menuItems = [
    { icon: "bi-person-circle",  label: "My Profile",          action: () => go("profile") },
    { icon: "bi-pencil-square",  label: "Edit Profile",         action: () => go("edit") },
    { icon: "bi-shield-lock",    label: "Change Password",      action: () => go("password") },
    { icon: "bi-camera",         label: "Change Profile Photo", action: () => go("photo") },
    { icon: theme === "dark" ? "bi-sun" : "bi-moon",
                                 label: `Switch to ${theme === "dark" ? "Light" : "Dark"} Mode`,
                                 action: toggleTheme },
    { icon: "bi-clock-history",  label: "Activity History",     action: () => go("activity") },
    { icon: "bi-bell",           label: "Notifications",        action: () => { setOpen(false); navigate("/notifications"); } },
    { divider: true },
    { icon: "bi-box-arrow-right",label: "Logout",               action: () => { logoutCtx(); navigate("/login"); } },
    { icon: "bi-trash",          label: "Delete Account",       action: () => go("delete"), danger: true },
  ];

  return (
    <div ref={dropRef} style={{ position: "relative" }}>
      {/* Avatar button */}
      <button
        onClick={() => { setOpen(o => !o); if (!profile) loadProfile(); }}
        style={{ background: "none", border: "none", cursor: "pointer", padding: 2,
          display: "flex", alignItems: "center", borderRadius: "50%" }}
        aria-label="Profile menu"
      >
        <Avatar username={user?.username} photoUrl={photoUrl} size={34} />
      </button>

      {/* Dropdown */}
      {open && (
        <div style={{
          position: "absolute", top: "calc(100% + 10px)", right: 0,
          width: 244, background: "var(--tf-bg-card2)",
          border: "1px solid var(--tf-border)", borderRadius: 14,
          boxShadow: "0 12px 40px rgba(0,0,0,0.45)",
          zIndex: 500, overflow: "hidden",
          animation: "tf-fade-in 0.15s ease",
        }}>
          {/* Header */}
          <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--tf-border)",
            display: "flex", gap: 10, alignItems: "center" }}>
            <Avatar username={user?.username} photoUrl={photoUrl} size={40} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: "var(--tf-text)",
                overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {user?.username}
              </div>
              <div style={{ fontSize: 11, color: "var(--tf-text-muted)",
                overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {user?.email || profile?.email}
              </div>
              <span style={{ fontSize: 10, fontWeight: 700, padding: "1px 7px", borderRadius: 20,
                background: (user?.role === "ADMIN" || user?.role === "SUPER_ADMIN") ? "rgba(255,154,92,0.15)" : "rgba(99,120,255,0.15)",
                color: (user?.role === "ADMIN" || user?.role === "SUPER_ADMIN") ? "#ff9a5c" : "var(--tf-accent)" }}>
                {user?.role}
              </span>
            </div>
          </div>

          {/* Menu items */}
          <div style={{ padding: "5px 0" }}>
            {menuItems.map((item, i) => item.divider ? (
              <div key={i} style={{ height: 1, background: "var(--tf-border)", margin: "4px 0" }} />
            ) : (
              <button key={i} onClick={item.action}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  width: "100%", padding: "9px 16px",
                  background: "none", border: "none",
                  color: item.danger ? "var(--tf-error)" : "var(--tf-text-muted)",
                  fontSize: 13, cursor: "pointer", textAlign: "left",
                  transition: "background 0.12s, color 0.12s",
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = item.danger ? "rgba(255,85,114,0.08)" : "rgba(99,120,255,0.08)";
                  e.currentTarget.style.color = item.danger ? "var(--tf-error)" : "var(--tf-text)";
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = "none";
                  e.currentTarget.style.color = item.danger ? "var(--tf-error)" : "var(--tf-text-muted)";
                }}
              >
                <i className={`bi ${item.icon}`} style={{ width: 16, textAlign: "center" }} />
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

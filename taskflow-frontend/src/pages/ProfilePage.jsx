import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import {
  getProfile, updateProfile, sendOtp, verifyOtp,
  changePassword, uploadPhoto, deleteAccount, getPhotoUrl,
} from "../services/profileService";

/* ─── Toast ──────────────────────────────────────────────────────────────── */
function Toast({ msg, type, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 3500); return () => clearTimeout(t); }, [onDone]);
  const isSuccess = type === "success";
  return (
    <div style={{
      position: "fixed", bottom: 28, right: 28, zIndex: 9999,
      background: isSuccess ? "rgba(0,212,170,0.12)" : "rgba(255,85,114,0.12)",
      border: `1px solid ${isSuccess ? "var(--tf-accent2)" : "var(--tf-error)"}`,
      color: isSuccess ? "var(--tf-accent2)" : "var(--tf-error)",
      padding: "13px 22px", borderRadius: 12, fontSize: 14, fontWeight: 500,
      display: "flex", alignItems: "center", gap: 10,
      boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
      animation: "tf-fade-in 0.25s ease",
    }}>
      <i className={`bi bi-${isSuccess ? "check-circle" : "exclamation-circle"}`} />
      {msg}
    </div>
  );
}

/* ─── Avatar ─────────────────────────────────────────────────────────────── */
function Avatar({ username, photoUrl, size = 80 }) {
  const colors = ["#6378ff","#00d4aa","#ff9a5c","#ff5572","#a855f7"];
  const color  = colors[(username?.charCodeAt(0) || 0) % colors.length];
  if (photoUrl) return (
    <img src={photoUrl} alt="avatar"
      style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover",
        border: "3px solid var(--tf-accent)", boxShadow: "0 0 20px var(--tf-accent-glow)" }} />
  );
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: `linear-gradient(135deg, ${color}, ${color}99)`,
      display: "flex", alignItems: "center", justifyContent: "center",
      color: "#fff", fontWeight: 800, fontSize: size * 0.38,
      border: "3px solid var(--tf-accent)", boxShadow: "0 0 20px var(--tf-accent-glow)",
    }}>
      {(username || "?")[0].toUpperCase()}
    </div>
  );
}

/* ─── Section card ───────────────────────────────────────────────────────── */
function Card({ children, style }) {
  return (
    <div style={{
      background: "var(--tf-bg-card)", border: "1px solid var(--tf-border)",
      borderRadius: 16, padding: "2rem", ...style,
    }}>{children}</div>
  );
}

/* ─── Section title ──────────────────────────────────────────────────────── */
function SectionTitle({ icon, title, subtitle }) {
  return (
    <div style={{ marginBottom: "1.5rem" }}>
      <h2 style={{
        fontFamily: "var(--tf-font-display)", fontSize: "1.25rem",
        fontWeight: 800, color: "var(--tf-text)", display: "flex",
        alignItems: "center", gap: 10, marginBottom: 4,
      }}>
        <i className={`bi ${icon}`} style={{ color: "var(--tf-accent)" }} />
        {title}
      </h2>
      {subtitle && <p style={{ fontSize: 13, color: "var(--tf-text-muted)" }}>{subtitle}</p>}
    </div>
  );
}

/* ─── Input ──────────────────────────────────────────────────────────────── */
function Input({ label, icon, type = "text", value, onChange, placeholder, disabled, hint, style: extra }) {
  return (
    <div className="tf-field">
      {label && <label className="tf-label">{label}</label>}
      <div className="tf-input-wrap">
        {icon && <i className={`bi ${icon} tf-icon-left`} />}
        <input
          className="tf-input"
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          style={{ paddingLeft: icon ? undefined : "0.9rem", ...extra }}
        />
      </div>
      {hint && <p style={{ fontSize: 12, color: "var(--tf-text-muted)", marginTop: 5 }}>{hint}</p>}
    </div>
  );
}

/* ─── Tabs ───────────────────────────────────────────────────────────────── */
const TABS = [
  { id: "profile",  icon: "bi-person-circle",  label: "My Profile"         },
  { id: "edit",     icon: "bi-pencil-square",   label: "Edit Profile"       },
  { id: "photo",    icon: "bi-camera",          label: "Profile Photo"      },
  { id: "password", icon: "bi-shield-lock",     label: "Change Password"    },
  { id: "theme",    icon: "bi-palette",         label: "Theme"              },
  { id: "activity", icon: "bi-clock-history",   label: "Activity History"   },
  { id: "delete",   icon: "bi-trash",           label: "Delete Account", danger: true },
];

/* ═══════════════════════════════════════════════════════════════════════════
   ProfilePage
═══════════════════════════════════════════════════════════════════════════ */
export default function ProfilePage() {
  const { user, logoutCtx } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [activeTab, setActiveTab] = useState(() => searchParams.get("tab") || "profile");
  const [profile, setProfile]     = useState(null);
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState("");
  const [toast, setToast]         = useState(null);

  // Edit form
  const [editForm, setEditForm] = useState({ username: "", bio: "" });

  // Password form
  const [pwStep, setPwStep]   = useState(1);
  const [pwForm, setPwForm]   = useState({ otp: "", newPassword: "", confirm: "" });
  const [showPw, setShowPw]   = useState(false);

  // Photo
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);

  // Delete
  const [delStep, setDelStep] = useState(1);
  const [delOtp, setDelOtp]   = useState("");
  const [delConfirm, setDelConfirm] = useState(false);

  const showToast = (msg, type = "success") => setToast({ msg, type });

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getProfile();
      setProfile(data);
      setEditForm({ username: data.username || "", bio: data.bio || "" });
    } catch { showToast("Failed to load profile", "error"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadProfile(); }, [loadProfile]);

  const photoUrl = profile?.profileImage ? getPhotoUrl(profile.profileImage) : null;
  const fmtDate  = (d) => d ? new Date(d).toLocaleString() : "—";

  const parseActivity = (log) => {
    try { return log ? JSON.parse(log) : []; } catch { return []; }
  };

  const switchTab = (id) => {
    setActiveTab(id);
    setError("");
    setSaving(false);
    setPwStep(1);
    setPwForm({ otp: "", newPassword: "", confirm: "" });
    setDelStep(1);
    setDelOtp("");
    setDelConfirm(false);
    setPhotoFile(null);
    setPhotoPreview(null);
  };

  /* ── Save profile ────────────────────────────────────────────────────── */
  const handleSaveProfile = async () => {
    if (!editForm.username.trim()) { setError("Username is required"); return; }
    setSaving(true); setError("");
    try {
      const updated = await updateProfile({ username: editForm.username.trim(), bio: editForm.bio });
      setProfile(p => ({ ...p, ...updated }));
      showToast("Profile updated successfully!");
    } catch (e) { setError(e.response?.data?.message || "Failed to update profile"); }
    finally { setSaving(false); }
  };

  /* ── Photo upload ────────────────────────────────────────────────────── */
  const handlePhotoSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoPreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  const handlePhotoSave = async () => {
    if (!photoFile) { setError("Please select a photo"); return; }
    setSaving(true); setError("");
    try {
      const res = await uploadPhoto(photoFile);
      setProfile(p => ({ ...p, profileImage: res.filename }));
      setPhotoFile(null); setPhotoPreview(null);
      showToast("Profile photo updated!");
    } catch (e) { setError(e.response?.data?.message || "Failed to upload photo"); }
    finally { setSaving(false); }
  };

  /* ── Change password ─────────────────────────────────────────────────── */
  const handleSendPwOtp = async () => {
    setSaving(true); setError("");
    try {
      await sendOtp();
      setPwStep(2);
      showToast("OTP sent to your email!");
    } catch (e) { setError(e.response?.data?.message || "Failed to send OTP"); }
    finally { setSaving(false); }
  };

  const handleChangePassword = async () => {
    if (!pwForm.otp)                             { setError("OTP is required"); return; }
    if (!pwForm.newPassword)                     { setError("New password is required"); return; }
    if (pwForm.newPassword.length < 6)           { setError("Password must be at least 6 characters"); return; }
    if (pwForm.newPassword !== pwForm.confirm)   { setError("Passwords do not match"); return; }
    setSaving(true); setError("");
    try {
      await changePassword(pwForm.otp, pwForm.newPassword);
      setPwStep(1);
      setPwForm({ otp: "", newPassword: "", confirm: "" });
      showToast("Password changed successfully!");
    } catch (e) { setError(e.response?.data?.message || "Failed to change password"); }
    finally { setSaving(false); }
  };

  /* ── Delete account ──────────────────────────────────────────────────── */
  const handleDeleteSendOtp = async () => {
    setSaving(true); setError("");
    try {
      await sendOtp();
      setDelStep(2);
      showToast("OTP sent to your email!");
    } catch (e) { setError(e.response?.data?.message || "Failed to send OTP"); }
    finally { setSaving(false); }
  };

  const handleDeleteAccount = async () => {
    if (!delOtp) { setError("Please enter the OTP"); return; }
    setSaving(true); setError("");
    try {
      await deleteAccount(delOtp);
      logoutCtx();
      navigate("/login");
    } catch (e) { setError(e.response?.data?.message || "Failed to delete account"); }
    finally { setSaving(false); }
  };

  /* ── Render content ──────────────────────────────────────────────────── */
  const renderContent = () => {
    if (loading) return (
      <div className="tf-loading" style={{ padding: "4rem" }}>
        <span className="tf-spinner large" /> Loading profile…
      </div>
    );

    switch (activeTab) {

      /* ── My Profile ─────────────────────────────────────────────────── */
      case "profile": return (
        <div>
          <SectionTitle icon="bi-person-circle" title="My Profile" subtitle="Your account information" />
          <div style={{ display: "flex", gap: "2rem", alignItems: "flex-start", flexWrap: "wrap" }}>
            {/* Avatar column */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, minWidth: 140 }}>
              <Avatar username={profile?.username} photoUrl={photoUrl} size={96} />
              <button className="tf-btn tf-btn-secondary" style={{ fontSize: 12, padding: "6px 14px" }}
                onClick={() => switchTab("photo")}>
                <i className="bi bi-camera" /> Change Photo
              </button>
            </div>
            {/* Info column */}
            <div style={{ flex: 1, minWidth: 260 }}>
              {[
                ["bi-person",        "Username",        profile?.username],
                ["bi-envelope",      "Email",           profile?.email],
                ["bi-shield-check",  "Role",            profile?.role],
                ["bi-chat-quote",    "Bio",             profile?.bio || "—"],
                ["bi-calendar-plus", "Account Created", fmtDate(profile?.createdAt)],
                ["bi-clock",         "Last Login",      fmtDate(profile?.lastLogin)],
              ].map(([icon, label, value]) => (
                <div key={label} style={{
                  display: "flex", alignItems: "center", gap: 14,
                  padding: "14px 0", borderBottom: "1px solid var(--tf-border)",
                }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: 9,
                    background: "rgba(99,120,255,0.1)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    flexShrink: 0,
                  }}>
                    <i className={`bi ${icon}`} style={{ color: "var(--tf-accent)", fontSize: 15 }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, color: "var(--tf-text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 2 }}>{label}</div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "var(--tf-text)" }}>{value}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: "1.5rem", flexWrap: "wrap" }}>
            <button className="tf-btn tf-btn-primary" onClick={() => switchTab("edit")}>
              <i className="bi bi-pencil-square" /> Edit Profile
            </button>
            <button className="tf-btn tf-btn-secondary" onClick={() => switchTab("password")}>
              <i className="bi bi-shield-lock" /> Change Password
            </button>
          </div>
        </div>
      );

      /* ── Edit Profile ────────────────────────────────────────────────── */
      case "edit": return (
        <div>
          <SectionTitle icon="bi-pencil-square" title="Edit Profile" subtitle="Update your username and bio" />
          {error && <div className="tf-alert tf-alert-error"><i className="bi bi-exclamation-circle" />{error}</div>}
          <div style={{ maxWidth: 480 }}>
            <Input label="Username" icon="bi-person" value={editForm.username}
              onChange={e => setEditForm(f => ({ ...f, username: e.target.value }))}
              placeholder="Your username" disabled={saving} />
            <div className="tf-field">
              <label className="tf-label">Bio / About</label>
              <textarea className="tf-input tf-textarea"
                value={editForm.bio}
                onChange={e => setEditForm(f => ({ ...f, bio: e.target.value }))}
                placeholder="Tell something about yourself…"
                rows={4} disabled={saving}
                style={{ paddingLeft: "0.9rem", resize: "vertical" }} />
              <p style={{ fontSize: 12, color: "var(--tf-text-muted)", marginTop: 5 }}>
                {(editForm.bio || "").length}/300 characters
              </p>
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
              <button className="tf-btn tf-btn-ghost" onClick={() => switchTab("profile")}>
                <i className="bi bi-arrow-left" /> Back
              </button>
              <button className="tf-btn tf-btn-primary" onClick={handleSaveProfile} disabled={saving}>
                {saving ? <><span className="tf-spinner" />Saving…</> : <><i className="bi bi-check-lg" />Save Changes</>}
              </button>
            </div>
          </div>
        </div>
      );

      /* ── Profile Photo ───────────────────────────────────────────────── */
      case "photo": return (
        <div>
          <SectionTitle icon="bi-camera" title="Profile Photo" subtitle="Upload a new profile picture" />
          {error && <div className="tf-alert tf-alert-error"><i className="bi bi-exclamation-circle" />{error}</div>}
          <div style={{ display: "flex", gap: "2rem", alignItems: "flex-start", flexWrap: "wrap" }}>
            {/* Preview */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
              <div style={{ fontSize: 12, color: "var(--tf-text-muted)", marginBottom: 4 }}>
                {photoPreview ? "New photo preview" : "Current photo"}
              </div>
              <Avatar
                username={profile?.username}
                photoUrl={photoPreview || photoUrl}
                size={120}
              />
            </div>
            {/* Upload area */}
            <div style={{ flex: 1, minWidth: 280 }}>
              <label style={{
                display: "flex", flexDirection: "column", alignItems: "center",
                justifyContent: "center", gap: 10, padding: "2rem",
                border: "2px dashed var(--tf-border)", borderRadius: 12,
                cursor: "pointer", transition: "border-color 0.2s",
                background: "rgba(99,120,255,0.03)",
              }}
                onMouseEnter={e => e.currentTarget.style.borderColor = "var(--tf-accent)"}
                onMouseLeave={e => e.currentTarget.style.borderColor = "var(--tf-border)"}
              >
                <i className="bi bi-cloud-upload" style={{ fontSize: 32, color: "var(--tf-accent)" }} />
                <span style={{ fontSize: 14, color: "var(--tf-text-muted)" }}>
                  {photoFile ? photoFile.name : "Click to select a photo"}
                </span>
                <span style={{ fontSize: 12, color: "var(--tf-text-muted)", opacity: 0.7 }}>
                  JPG, PNG, GIF — max 5MB
                </span>
                <input type="file" accept="image/*" style={{ display: "none" }} onChange={handlePhotoSelect} />
              </label>
              <div style={{ display: "flex", gap: 10, marginTop: "1rem" }}>
                <button className="tf-btn tf-btn-ghost" onClick={() => switchTab("profile")}>
                  <i className="bi bi-arrow-left" /> Back
                </button>
                <button className="tf-btn tf-btn-primary" onClick={handlePhotoSave}
                  disabled={saving || !photoFile}>
                  {saving ? <><span className="tf-spinner" />Uploading…</> : <><i className="bi bi-upload" />Upload Photo</>}
                </button>
              </div>
            </div>
          </div>
        </div>
      );

      /* ── Change Password ─────────────────────────────────────────────── */
      case "password": return (
        <div>
          <SectionTitle icon="bi-shield-lock" title="Change Password"
            subtitle="Secure your account with a new password" />
          {error && <div className="tf-alert tf-alert-error"><i className="bi bi-exclamation-circle" />{error}</div>}
          <div style={{ maxWidth: 440 }}>
            {pwStep === 1 ? (
              <>
                {/* Step 1 */}
                <div style={{
                  padding: "1.25rem", background: "rgba(99,120,255,0.06)",
                  border: "1px solid var(--tf-border)", borderRadius: 12, marginBottom: "1.5rem",
                }}>
                  <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                    <i className="bi bi-info-circle" style={{ color: "var(--tf-accent)", marginTop: 2, flexShrink: 0 }} />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14, color: "var(--tf-text)", marginBottom: 4 }}>
                        How it works
                      </div>
                      <ol style={{ fontSize: 13, color: "var(--tf-text-muted)", paddingLeft: "1.2rem", lineHeight: 1.8, margin: 0 }}>
                        <li>Click <strong>Send OTP</strong> — we'll email a 6-digit code to <strong style={{ color: "var(--tf-accent)" }}>{profile?.email}</strong></li>
                        <li>Enter the OTP along with your new password</li>
                        <li>Done!</li>
                      </ol>
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                  <button className="tf-btn tf-btn-ghost" onClick={() => switchTab("profile")}>
                    <i className="bi bi-arrow-left" /> Back
                  </button>
                  <button className="tf-btn tf-btn-primary" onClick={handleSendPwOtp} disabled={saving}>
                    {saving ? <><span className="tf-spinner" />Sending…</> : <><i className="bi bi-send" />Send OTP to Email</>}
                  </button>
                </div>
              </>
            ) : (
              <>
                {/* Step 2 */}
                <div className="tf-alert tf-alert-success" style={{ marginBottom: "1.5rem" }}>
                  <i className="bi bi-check-circle" />
                  OTP sent to <strong>{profile?.email}</strong>. Check your inbox.
                </div>
                <Input label="OTP Code" icon="bi-shield-lock" value={pwForm.otp}
                  onChange={e => setPwForm(f => ({ ...f, otp: e.target.value.replace(/\D/g,"").slice(0,6) }))}
                  placeholder="6-digit OTP" disabled={saving}
                  style={{ letterSpacing: "0.3em", textAlign: "center" }} />
                <div className="tf-field">
                  <label className="tf-label">New Password</label>
                  <div className="tf-input-wrap">
                    <i className="bi bi-lock tf-icon-left" />
                    <input className="tf-input" type={showPw ? "text" : "password"}
                      value={pwForm.newPassword}
                      onChange={e => setPwForm(f => ({ ...f, newPassword: e.target.value }))}
                      placeholder="Min 6 characters" disabled={saving}
                      style={{ paddingRight: "2.8rem" }} />
                    <button type="button" className="tf-eye-btn" onClick={() => setShowPw(p => !p)}>
                      <i className={`bi bi-eye${showPw ? "-slash" : ""}`} />
                    </button>
                  </div>
                </div>
                <Input label="Confirm New Password" icon="bi-lock-fill"
                  type={showPw ? "text" : "password"}
                  value={pwForm.confirm}
                  onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))}
                  placeholder="Repeat new password" disabled={saving} />
                <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                  <button className="tf-btn tf-btn-ghost" onClick={() => setPwStep(1)}>
                    <i className="bi bi-arrow-left" /> Back
                  </button>
                  <button className="tf-btn tf-btn-primary" onClick={handleChangePassword} disabled={saving}>
                    {saving ? <><span className="tf-spinner" />Changing…</> : <><i className="bi bi-shield-check" />Change Password</>}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      );

      /* ── Theme ───────────────────────────────────────────────────────── */
      case "theme": return (
        <div>
          <SectionTitle icon="bi-palette" title="Theme" subtitle="Choose your preferred appearance" />
          <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", maxWidth: 600 }}>
            {[
              { id: "dark",  label: "Dark Mode",  icon: "bi-moon-stars-fill",
                desc: "Easy on the eyes. Great for night use.",
                bg: "#080c18", accent: "#6378ff" },
              { id: "light", label: "Light Mode", icon: "bi-sun-fill",
                desc: "Clean and bright. Great for daytime.",
                bg: "#f0f2f8", accent: "#4f63e0" },
            ].map(opt => (
              <div key={opt.id}
                onClick={() => opt.id !== theme && toggleTheme()}
                style={{
                  flex: "1 1 220px", padding: "1.5rem", borderRadius: 14, cursor: "pointer",
                  border: `2px solid ${theme === opt.id ? "var(--tf-accent)" : "var(--tf-border)"}`,
                  background: theme === opt.id ? "rgba(99,120,255,0.07)" : "var(--tf-bg-card2)",
                  transition: "all 0.2s",
                  boxShadow: theme === opt.id ? "0 0 20px var(--tf-accent-glow)" : "none",
                }}>
                {/* Mini preview */}
                <div style={{
                  height: 80, borderRadius: 10, marginBottom: "1rem",
                  background: opt.bg, border: "1px solid rgba(255,255,255,0.1)",
                  display: "flex", flexDirection: "column", overflow: "hidden",
                }}>
                  <div style={{ height: 18, background: opt.accent + "33", display: "flex", alignItems: "center", padding: "0 8px", gap: 4 }}>
                    {[0,1,2].map(i => <div key={i} style={{ width: 5, height: 5, borderRadius: "50%", background: opt.accent + "88" }} />)}
                  </div>
                  <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <div style={{ width: 60, height: 8, borderRadius: 4, background: opt.accent + "66" }} />
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                  <i className={`bi ${opt.icon}`} style={{ color: opt.accent, fontSize: 18 }} />
                  <span style={{ fontWeight: 700, fontSize: 15, color: "var(--tf-text)" }}>{opt.label}</span>
                  {theme === opt.id && (
                    <span style={{ marginLeft: "auto", fontSize: 11, fontWeight: 700,
                      color: "var(--tf-accent)", background: "rgba(99,120,255,0.15)",
                      padding: "2px 8px", borderRadius: 20 }}>Active</span>
                  )}
                </div>
                <p style={{ fontSize: 12, color: "var(--tf-text-muted)", margin: 0 }}>{opt.desc}</p>
              </div>
            ))}
          </div>
          <p style={{ fontSize: 12, color: "var(--tf-text-muted)", marginTop: "1rem" }}>
            <i className="bi bi-info-circle" style={{ marginRight: 6 }} />
            Theme preference is saved automatically and persists after refresh.
          </p>
        </div>
      );

      /* ── Activity History ─────────────────────────────────────────────── */
      case "activity": {
        const activities = parseActivity(profile?.activityLog);
        return (
          <div>
            <SectionTitle icon="bi-clock-history" title="Activity History"
              subtitle="A log of recent actions on your account" />
            {/* Last login highlight */}
            <div style={{
              padding: "1rem 1.25rem", marginBottom: "1.5rem",
              background: "rgba(99,120,255,0.07)", border: "1px solid var(--tf-border)",
              borderRadius: 12, display: "flex", alignItems: "center", gap: 12,
            }}>
              <div style={{ width: 40, height: 40, borderRadius: "50%",
                background: "rgba(0,212,170,0.15)", display: "flex",
                alignItems: "center", justifyContent: "center" }}>
                <i className="bi bi-clock" style={{ color: "var(--tf-accent2)", fontSize: 18 }} />
              </div>
              <div>
                <div style={{ fontSize: 12, color: "var(--tf-text-muted)", marginBottom: 2 }}>Last Login</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: "var(--tf-text)" }}>
                  {fmtDate(profile?.lastLogin)}
                </div>
              </div>
            </div>
            {activities.length === 0 ? (
              <div className="tf-empty">
                <i className="bi bi-clock-history" />
                <p>No activity recorded yet.</p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {activities.map((a, i) => (
                  <div key={i} style={{
                    display: "flex", alignItems: "center", gap: 14,
                    padding: "12px 16px", borderRadius: 10,
                    background: "var(--tf-bg-card2)", border: "1px solid var(--tf-border)",
                  }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: "50%", flexShrink: 0,
                      background: "rgba(99,120,255,0.12)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                      <i className="bi bi-activity" style={{ color: "var(--tf-accent)", fontSize: 13 }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 500, color: "var(--tf-text)" }}>{a.action}</div>
                    </div>
                    <div style={{ fontSize: 12, color: "var(--tf-text-muted)", whiteSpace: "nowrap" }}>{a.time}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      }

      /* ── Delete Account ──────────────────────────────────────────────── */
      case "delete": return (
        <div>
          <SectionTitle icon="bi-trash" title="Delete Account"
            subtitle="Permanently remove your account and all associated data" />
          {error && <div className="tf-alert tf-alert-error"><i className="bi bi-exclamation-circle" />{error}</div>}
          <div style={{ maxWidth: 480 }}>
            {/* Warning */}
            <div style={{
              padding: "1.25rem", background: "rgba(255,85,114,0.07)",
              border: "1px solid rgba(255,85,114,0.25)", borderRadius: 12, marginBottom: "1.5rem",
            }}>
              <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <i className="bi bi-exclamation-triangle-fill" style={{ color: "var(--tf-error)", fontSize: 18, flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: "var(--tf-error)", marginBottom: 6 }}>
                    This action cannot be undone
                  </div>
                  <ul style={{ fontSize: 13, color: "var(--tf-text-muted)", paddingLeft: "1.2rem", lineHeight: 1.9, margin: 0 }}>
                    <li>Your profile and all data will be permanently deleted</li>
                    <li>You will be logged out immediately</li>
                    <li>You cannot recover your account after deletion</li>
                  </ul>
                </div>
              </div>
            </div>

            {delStep === 1 && !delConfirm && (
              <button className="tf-btn tf-btn-danger"
                onClick={() => setDelConfirm(true)}>
                <i className="bi bi-trash" /> I understand, delete my account
              </button>
            )}

            {delStep === 1 && delConfirm && (
              <>
                <p style={{ fontSize: 13, color: "var(--tf-text-muted)", marginBottom: "1rem" }}>
                  We'll send a verification OTP to <strong style={{ color: "var(--tf-text)" }}>{profile?.email}</strong> to confirm deletion.
                </p>
                <div style={{ display: "flex", gap: 10 }}>
                  <button className="tf-btn tf-btn-ghost" onClick={() => setDelConfirm(false)}>Cancel</button>
                  <button className="tf-btn tf-btn-danger" onClick={handleDeleteSendOtp} disabled={saving}>
                    {saving ? <><span className="tf-spinner" />Sending…</> : <><i className="bi bi-send" />Send OTP</>}
                  </button>
                </div>
              </>
            )}

            {delStep === 2 && (
              <>
                <div className="tf-alert tf-alert-success" style={{ marginBottom: "1.5rem" }}>
                  <i className="bi bi-check-circle" /> OTP sent! Check your email inbox.
                </div>
                <Input label="Enter OTP to confirm deletion" icon="bi-shield-lock"
                  value={delOtp}
                  onChange={e => setDelOtp(e.target.value.replace(/\D/g,"").slice(0,6))}
                  placeholder="6-digit OTP" disabled={saving}
                  style={{ letterSpacing: "0.3em", textAlign: "center" }} />
                <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                  <button className="tf-btn tf-btn-ghost" onClick={() => { setDelStep(1); setDelConfirm(false); setDelOtp(""); }}>
                    Cancel
                  </button>
                  <button className="tf-btn tf-btn-danger" onClick={handleDeleteAccount}
                    disabled={saving || delOtp.length < 6}>
                    {saving ? <><span className="tf-spinner" />Deleting…</> : <><i className="bi bi-trash" />Delete My Account</>}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      );

      default: return null;
    }
  };

  /* ── Page layout ─────────────────────────────────────────────────────── */
  return (
    <div className="tf-page">
      <Navbar />
      <main className="tf-main">
        {/* Page header */}
        <div className="tf-page-header">
          <div>
            <h1 className="tf-page-title">
              <i className="bi bi-person-circle" /> Profile Settings
            </h1>
            <p className="tf-page-desc">Manage your account, security and preferences</p>
          </div>
          <button className="tf-btn tf-btn-ghost" onClick={() => navigate(-1)}>
            <i className="bi bi-arrow-left" /> Back
          </button>
        </div>

        <div style={{ display: "flex", gap: "1.5rem", alignItems: "flex-start", flexWrap: "wrap" }}>
          {/* ── Sidebar tabs ────────────────────────────────────────────── */}
          <div style={{
            width: 220, flexShrink: 0,
            background: "var(--tf-bg-card)", border: "1px solid var(--tf-border)",
            borderRadius: 14, overflow: "hidden", padding: "0.5rem 0",
          }}>
            {/* User mini-card */}
            <div style={{ padding: "1rem 1.25rem", borderBottom: "1px solid var(--tf-border)", marginBottom: "0.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Avatar username={profile?.username} photoUrl={photoUrl} size={40} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 13, color: "var(--tf-text)",
                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {profile?.username || user?.username}
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 700, padding: "1px 7px", borderRadius: 20,
                    background: "rgba(99,120,255,0.12)", color: "var(--tf-accent)" }}>
                    {profile?.role || user?.role}
                  </span>
                </div>
              </div>
            </div>

            {TABS.map(tab => (
              <button key={tab.id} onClick={() => switchTab(tab.id)}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  width: "100%", padding: "10px 16px",
                  background: activeTab === tab.id
                    ? (tab.danger ? "rgba(255,85,114,0.1)" : "rgba(99,120,255,0.1)")
                    : "none",
                  border: "none",
                  borderLeft: `3px solid ${activeTab === tab.id
                    ? (tab.danger ? "var(--tf-error)" : "var(--tf-accent)")
                    : "transparent"}`,
                  color: activeTab === tab.id
                    ? (tab.danger ? "var(--tf-error)" : "var(--tf-accent)")
                    : (tab.danger ? "var(--tf-error)" : "var(--tf-text-muted)"),
                  fontSize: 13, fontWeight: activeTab === tab.id ? 700 : 400,
                  cursor: "pointer", textAlign: "left",
                  transition: "all 0.15s",
                }}
                onMouseEnter={e => { if (activeTab !== tab.id) e.currentTarget.style.background = "rgba(99,120,255,0.05)"; }}
                onMouseLeave={e => { if (activeTab !== tab.id) e.currentTarget.style.background = "none"; }}
              >
                <i className={`bi ${tab.icon}`} style={{ width: 16, textAlign: "center", flexShrink: 0 }} />
                {tab.label}
              </button>
            ))}
          </div>

          {/* ── Main content ─────────────────────────────────────────────── */}
          <Card style={{ flex: 1, minWidth: 0, minHeight: 400 }}>
            {renderContent()}
          </Card>
        </div>
      </main>

      {toast && <Toast msg={toast.msg} type={toast.type} onDone={() => setToast(null)} />}
    </div>
  );
}

/**
 * AuthContext.jsx
 *
 * Global authentication state using React Context API.
 * Replaces scattered localStorage calls across components.
 *
 * Provides:
 *   - user        → current logged-in user object { username, email, role }
 *   - token       → JWT token string
 *   - isAuth      → boolean, true if logged in
 *   - loginCtx()  → save session and update context
 *   - logoutCtx() → clear session and update context
 */
import React, { createContext, useContext, useState, useCallback } from "react";
import {
  getToken,
  getUser,
  isAuthenticated,
  logout as authLogout,
} from "../services/authService";

// ── Create the context ────────────────────────────────────────────────────────
const AuthContext = createContext(null);

// ── Provider component ────────────────────────────────────────────────────────
export function AuthProvider({ children }) {
  // Initialize from localStorage so page refresh keeps user logged in
  const [user,  setUser]  = useState(() => getUser());
  const [token, setToken] = useState(() => getToken());

  /** Called after successful login — saves to localStorage AND updates context */
  /** Called after login() — just updates React state (localStorage already saved by login()) */
  const loginCtx = useCallback((tokenValue, userObj) => {
    setToken(tokenValue);
    setUser(userObj);
  }, []);

  /** Called on logout — clears localStorage AND resets context */
  const logoutCtx = useCallback(() => {
    authLogout();
    setToken(null);
    setUser(null);
  }, []);

  const value = {
    user,
    token,
    isAuth: !!token && isAuthenticated(),
    loginCtx,
    logoutCtx,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// ── Custom hook ───────────────────────────────────────────────────────────────
/**
 * useAuth() — access auth context from any component.
 *
 * Usage:
 *   const { user, isAuth, loginCtx, logoutCtx } = useAuth();
 */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}

export default AuthContext;

export function decodeJwtPayload(token) {
  if (!token) return null;
  try {
    const b64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(decodeURIComponent(atob(b64).split("").map(c =>
      "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)).join("")));
  } catch { return null; }
}
export function formatExpiry(exp) {
  if (!exp) return "Unknown";
  return new Date(exp * 1000).toLocaleString();
}
export function truncateJwt(token) {
  if (!token) return "—";
  const p = token.split(".");
  return p.length === 3 ? `${p[0]}.${p[1].slice(0, 18)}…` : token.slice(0, 40) + "…";
}

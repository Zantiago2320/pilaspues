import { SESSION_KEYS } from "./config.js";

export function saveSession(authResponse) {
  if (!authResponse || typeof authResponse.token !== "string" || !authResponse.token) {
    throw new Error("La respuesta de inicio de sesión no contiene un token válido.");
  }

  localStorage.setItem(SESSION_KEYS.token, authResponse.token);
  localStorage.setItem(SESSION_KEYS.fullName, authResponse.fullName ?? "");
  localStorage.setItem(SESSION_KEYS.email, authResponse.email ?? "");
  localStorage.setItem(SESSION_KEYS.role, authResponse.role ?? "");
}

export function getSession() {
  const token = localStorage.getItem(SESSION_KEYS.token);
  if (!token) {
    return null;
  }

  return {
    token,
    fullName: localStorage.getItem(SESSION_KEYS.fullName) ?? "",
    email: localStorage.getItem(SESSION_KEYS.email) ?? "",
    role: localStorage.getItem(SESSION_KEYS.role) ?? ""
  };
}

export function requireAuth() {
  const session = getSession();
  if (!session) {
    window.location.replace("index.html");
    return null;
  }
  return session;
}

export function requireRole(role) {
  const session = requireAuth();
  if (!session) {
    return null;
  }
  if (session.role !== role) {
    window.location.replace("dashboard.html");
    return null;
  }
  return session;
}

export function logout() {
  for (const key of Object.values(SESSION_KEYS)) {
    localStorage.removeItem(key);
  }
  window.location.replace("index.html");
}

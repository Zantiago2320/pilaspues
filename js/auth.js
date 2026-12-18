import { SESSION_KEYS } from "./config.js";

export function saveSession(authResponse) {
  if (!authResponse || typeof authResponse.token !== "string" || !authResponse.token) {
    throw new Error("La respuesta de inicio de sesión no contiene un token válido.");
  }

  try {
    localStorage.setItem(SESSION_KEYS.token, authResponse.token);
    localStorage.setItem(SESSION_KEYS.fullName, authResponse.fullName ?? "");
    localStorage.setItem(SESSION_KEYS.email, authResponse.email ?? "");
    localStorage.setItem(SESSION_KEYS.role, authResponse.role ?? "");
  } catch (error) {
    throw new Error("No se pudo guardar la sesión en el navegador.", { cause: error });
  }
}

export function getSession() {
  let token;
  try {
    token = localStorage.getItem(SESSION_KEYS.token);
  } catch (error) {
    throw new Error("No se pudo leer la sesión guardada en el navegador.", { cause: error });
  }
  if (!token) {
    return null;
  }

  try {
    return {
      token,
      fullName: localStorage.getItem(SESSION_KEYS.fullName) ?? "",
      email: localStorage.getItem(SESSION_KEYS.email) ?? "",
      role: localStorage.getItem(SESSION_KEYS.role) ?? ""
    };
  } catch (error) {
    throw new Error("No se pudo leer la sesión guardada en el navegador.", { cause: error });
  }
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
  try {
    for (const key of Object.values(SESSION_KEYS)) {
      localStorage.removeItem(key);
    }
  } catch (error) {
    throw new Error("No se pudo borrar la sesión guardada en el navegador.", { cause: error });
  }
  window.location.replace("index.html");
}

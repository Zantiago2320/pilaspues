import { API_BASE_URL, SESSION_KEYS } from "./config.js";

async function request(method, path, body, query) {
  const url = new URL(path, API_BASE_URL);

  if (query && typeof query === "object") {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }

  const headers = new Headers({ Accept: "application/json" });
  const token = localStorage.getItem(SESSION_KEYS.token);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch (error) {
    throw new Error("No se pudo conectar con el servidor. Comprueba tu conexión e inténtalo de nuevo.", { cause: error });
  }

  if (response.status === 401) {
    clearSession();
    window.location.assign("index.html");
  }

  if (response.status === 204) {
    if (!response.ok) {
      throw new Error(`La solicitud falló con el código HTTP ${response.status}.`);
    }
    return null;
  }

  let payload;
  const responseText = await response.text();
  if (responseText) {
    try {
      payload = JSON.parse(responseText);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const message = payload && typeof payload.message === "string"
      ? payload.message
      : `La solicitud falló con el código HTTP ${response.status}.`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return payload ?? null;
}

function clearSession() {
  for (const key of Object.values(SESSION_KEYS)) {
    localStorage.removeItem(key);
  }
}

export function get(path, query) {
  return request("GET", path, undefined, query);
}

export function post(path, body) {
  return request("POST", path, body);
}

export function put(path, body) {
  return request("PUT", path, body);
}

export function patch(path, body) {
  return request("PATCH", path, body);
}

export function del(path) {
  return request("DELETE", path);
}

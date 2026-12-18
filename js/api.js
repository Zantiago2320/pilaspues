import { API_BASE_URL, SESSION_KEYS, USE_MOCK } from "./config.js";

const mockApi = USE_MOCK ? import("./mock-api.js") : null;

async function request(method, path, body, query) {
  if (USE_MOCK) {
    const mock = await mockApi;
    try {
      if (method === "GET") {
        return await mock.get(path, query);
      }
      if (method === "DELETE") {
        return await mock.del(path);
      }
      return await mock[method.toLowerCase()](path, body);
    } catch (error) {
      if (error.status === 401 && !path.startsWith("/api/auth/")) {
        clearSession();
        window.location.assign("index.html");
      }
      throw error;
    }
  }

  const url = new URL(path, API_BASE_URL);

  if (query && typeof query === "object") {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }

  const headers = new Headers({ Accept: "application/json" });
  const token = readSessionToken();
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

  if (response.status === 401 && !path.startsWith("/api/auth/")) {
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
    error.payload = payload;
    throw error;
  }

  return payload ?? null;
}

function clearSession() {
  try {
    for (const key of Object.values(SESSION_KEYS)) {
      localStorage.removeItem(key);
    }
  } catch (error) {
    throw new Error("No se pudo borrar la sesión guardada en el navegador.", { cause: error });
  }
}

function readSessionToken() {
  try {
    return localStorage.getItem(SESSION_KEYS.token);
  } catch (error) {
    throw new Error("No se pudo leer la sesión guardada en el navegador.", { cause: error });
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

export async function resetMockData() {
  if (!USE_MOCK) {
    throw new Error("El restablecimiento solo está disponible en modo local.");
  }
  const mock = await mockApi;
  return mock.resetMockData();
}

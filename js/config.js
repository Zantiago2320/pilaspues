// Cambia esta URL por la dirección del backend cuando despliegues la aplicación.
export const API_BASE_URL = "http://localhost:8080";
// true = datos locales en el navegador; false = backend real
export const USE_MOCK = true;

export const SESSION_KEYS = Object.freeze({
  token: "pilaspues_token",
  fullName: "pilaspues_fullName",
  email: "pilaspues_email",
  role: "pilaspues_role"
});

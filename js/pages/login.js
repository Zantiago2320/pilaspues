import { post } from "../api.js";
import { getSession, saveSession } from "../auth.js";

const form = document.getElementById("login-form");
const errorNotice = document.getElementById("form-error");
const fields = {
  email: document.getElementById("email"),
  password: document.getElementById("password")
};

if (getSession()) {
  window.location.replace("dashboard.html");
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearErrors();
  errorNotice.hidden = true;

  const email = fields.email.value.trim();
  const password = fields.password.value;
  let isValid = true;

  if (!email) {
    setFieldError("email", "El correo electrónico es obligatorio.");
    isValid = false;
  } else if (!isValidEmail(email)) {
    setFieldError("email", "Escribe un correo electrónico válido.");
    isValid = false;
  }
  if (!password) {
    setFieldError("password", "La contraseña es obligatoria.");
    isValid = false;
  } else if (password.length < 8) {
    setFieldError("password", "La contraseña debe tener al menos 8 caracteres.");
    isValid = false;
  }
  if (!isValid) {
    return;
  }

  const submitButton = form.querySelector("[type='submit']");
  submitButton.disabled = true;
  try {
    const response = await post("/api/auth/login", { email, password });
    saveSession(response);
    window.location.assign("dashboard.html");
  } catch (error) {
    errorNotice.textContent = error.message || "No se pudo iniciar sesión. Inténtalo de nuevo.";
    errorNotice.hidden = false;
  } finally {
    submitButton.disabled = false;
  }
});

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function setFieldError(name, message) {
  const input = fields[name];
  input.setAttribute("aria-invalid", "true");
  document.getElementById(`${name}-error`).textContent = message;
}

function clearErrors() {
  Object.entries(fields).forEach(([name, input]) => {
    input.removeAttribute("aria-invalid");
    document.getElementById(`${name}-error`).textContent = "";
  });
}

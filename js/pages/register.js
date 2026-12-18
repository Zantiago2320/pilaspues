import { post } from "../api.js";

const form = document.getElementById("register-form");
const errorNotice = document.getElementById("form-error");
const successNotice = document.getElementById("form-success");
const fields = {
  fullName: document.getElementById("fullName"),
  email: document.getElementById("email"),
  password: document.getElementById("password")
};

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearErrors();
  errorNotice.hidden = true;
  successNotice.hidden = true;

  const values = {
    fullName: fields.fullName.value.trim(),
    email: fields.email.value.trim(),
    password: fields.password.value
  };
  let isValid = true;

  if (!values.fullName) {
    setFieldError("fullName", "El nombre completo es obligatorio.");
    isValid = false;
  } else if (values.fullName.length > 120) {
    setFieldError("fullName", "El nombre no puede superar 120 caracteres.");
    isValid = false;
  }
  if (!values.email) {
    setFieldError("email", "El correo electrónico es obligatorio.");
    isValid = false;
  } else if (!isValidEmail(values.email)) {
    setFieldError("email", "Escribe un correo electrónico válido.");
    isValid = false;
  } else if (values.email.length > 190) {
    setFieldError("email", "El correo no puede superar 190 caracteres.");
    isValid = false;
  }
  if (!values.password) {
    setFieldError("password", "La contraseña es obligatoria.");
    isValid = false;
  } else if (values.password.length < 8 || values.password.length > 72) {
    setFieldError("password", "La contraseña debe tener entre 8 y 72 caracteres.");
    isValid = false;
  }
  if (!isValid) {
    return;
  }

  const submitButton = form.querySelector("[type='submit']");
  submitButton.disabled = true;
  try {
    const response = await post("/api/auth/register", values);
    successNotice.textContent = `Cuenta creada para ${response.fullName}. Ya puedes iniciar sesión.`;
    successNotice.hidden = false;
    form.reset();
  } catch (error) {
    errorNotice.textContent = error.message || "No se pudo crear la cuenta. Inténtalo de nuevo.";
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

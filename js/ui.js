import { logout } from "./auth.js";
import { resetMockData } from "./api.js";
import { USE_MOCK } from "./config.js";
import { closeModal, openModal } from "./modal.js";

export function setupShell(session) {
  document.querySelectorAll("[data-user-name]").forEach((element) => {
    element.textContent = session.fullName || session.email || "Usuario";
  });

  document.querySelectorAll("[data-admin-link]").forEach((link) => {
    link.hidden = session.role !== "ADMIN";
  });

  document.querySelectorAll("[data-logout]").forEach((button) => {
    button.addEventListener("click", logout);
  });

  if (USE_MOCK) {
    addLocalModeLabel();
    addResetDataButton();
  }

  const menuToggle = document.querySelector("[data-menu-toggle]");
  const sidebar = document.getElementById("app-sidebar");
  if (menuToggle && sidebar) {
    const backdrop = document.createElement("button");
    backdrop.type = "button";
    backdrop.className = "sidebar-backdrop";
    backdrop.setAttribute("aria-label", "Cerrar menú de navegación");
    document.body.append(backdrop);

    const closeMenu = () => {
      document.body.classList.remove("sidebar-open");
      menuToggle.setAttribute("aria-expanded", "false");
    };

    menuToggle.addEventListener("click", () => {
      const isOpen = document.body.classList.toggle("sidebar-open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });
    backdrop.addEventListener("click", closeMenu);
    sidebar.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
    window.addEventListener("resize", () => {
      if (window.innerWidth > 720) {
        closeMenu();
      }
    });
  }
}

function addLocalModeLabel() {
  const title = document.querySelector(".topbar-title");
  if (!title || title.querySelector(".local-mode-label")) {
    return;
  }
  const label = document.createElement("span");
  label.className = "badge local-mode-label";
  label.textContent = "Modo local";
  title.append(label);
}

function addResetDataButton() {
  const sidebar = document.getElementById("app-sidebar");
  const footer = sidebar?.querySelector(".sidebar-footer");
  if (!sidebar || !footer || sidebar.querySelector("[data-reset-local-data]")) {
    return;
  }

  const button = document.createElement("button");
  button.className = "button button-secondary button-small local-reset-button";
  button.type = "button";
  button.dataset.resetLocalData = "";
  button.textContent = "Restablecer datos de ejemplo";
  sidebar.insertBefore(button, footer);

  const dialog = createResetDialog();
  document.body.append(dialog);
  button.addEventListener("click", () => openModal(dialog));
  dialog.querySelector("[data-cancel-reset]").addEventListener("click", () => closeModal(dialog));
  dialog.querySelector("[data-confirm-reset]").addEventListener("click", async () => {
    const confirmButton = dialog.querySelector("[data-confirm-reset]");
    confirmButton.disabled = true;
    try {
      await resetMockData();
      window.location.replace("index.html");
    } catch (error) {
      closeModal(dialog);
      showToast(error.message || "No se pudieron restablecer los datos.", "error");
    } finally {
      confirmButton.disabled = false;
    }
  });
}

function createResetDialog() {
  const dialog = document.createElement("dialog");
  dialog.className = "local-reset-dialog";
  dialog.setAttribute("aria-labelledby", "reset-dialog-title");

  const panel = document.createElement("div");
  panel.className = "local-reset-dialog-panel";
  const title = document.createElement("h2");
  title.id = "reset-dialog-title";
  title.textContent = "Restablecer datos de ejemplo";
  const message = document.createElement("p");
  message.textContent = "Se borrarán los cambios guardados y se restaurarán los datos iniciales. Se cerrará la sesión actual.";
  const actions = document.createElement("div");
  actions.className = "local-reset-dialog-actions";
  const cancel = document.createElement("button");
  cancel.className = "button button-quiet";
  cancel.type = "button";
  cancel.dataset.cancelReset = "";
  cancel.textContent = "Cancelar";
  const confirm = document.createElement("button");
  confirm.className = "button button-primary";
  confirm.type = "button";
  confirm.dataset.confirmReset = "";
  confirm.textContent = "Restablecer";
  actions.append(cancel, confirm);
  panel.append(title, message, actions);
  dialog.append(panel);
  return dialog;
}

export function showToast(message, type = "success") {
  const region = getToastRegion();
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.setAttribute("role", type === "error" ? "alert" : "status");
  toast.textContent = String(message);
  region.append(toast);
  window.setTimeout(() => toast.remove(), 5000);
}

function getToastRegion() {
  let region = document.querySelector(".toast-region");
  if (!region) {
    region = document.createElement("div");
    region.className = "toast-region";
    region.setAttribute("aria-label", "Notificaciones");
    document.body.append(region);
  }
  return region;
}

export function formatDate(dateValue) {
  if (!dateValue) {
    return "Sin fecha";
  }
  const date = new Date(`${dateValue}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return "Fecha no válida";
  }
  return new Intl.DateTimeFormat("es", { dateStyle: "medium" }).format(date);
}

export function formatDateTime(dateTimeValue) {
  if (!dateTimeValue) {
    return "Sin fecha";
  }
  const date = new Date(dateTimeValue);
  if (Number.isNaN(date.getTime())) {
    return "Fecha no válida";
  }
  return new Intl.DateTimeFormat("es", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function applyCategoryColor(element, color) {
  if (!(element instanceof HTMLElement) || typeof color !== "string" || !/^#[0-9A-Fa-f]{6}$/.test(color)) {
    return;
  }
  element.style.setProperty("--category-color", color.toUpperCase());
}

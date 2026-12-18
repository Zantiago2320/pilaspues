import { logout } from "./auth.js";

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

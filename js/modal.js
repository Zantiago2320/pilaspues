export function openModal(dialog) {
  if (!(dialog instanceof HTMLDialogElement)) {
    throw new TypeError("El modal debe ser un elemento <dialog>.");
  }
  if (!dialog.open) {
    dialog.showModal();
  }
}

export function closeModal(dialog) {
  if (!(dialog instanceof HTMLDialogElement)) {
    throw new TypeError("El modal debe ser un elemento <dialog>.");
  }
  if (dialog.open) {
    dialog.close();
  }
}

export function validateForm(form) {
  if (!(form instanceof HTMLFormElement)) {
    throw new TypeError("La validación requiere un formulario HTML.");
  }
  form.querySelectorAll("[aria-invalid='true']").forEach((field) => field.removeAttribute("aria-invalid"));
  if (form.checkValidity()) {
    return true;
  }
  const invalidField = form.querySelector(":invalid");
  if (invalidField) {
    invalidField.setAttribute("aria-invalid", "true");
    invalidField.focus();
    invalidField.reportValidity();
  }
  return false;
}

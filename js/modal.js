const TASK_FIELDS = [
  { name: "title", label: "Título", type: "text", required: true, maxLength: 200 },
  { name: "description", label: "Descripción", type: "textarea", maxLength: 500 },
  { name: "categoryId", label: "Categoría", type: "select", required: true, options: "categories" },
  { name: "priority", label: "Prioridad", type: "select", required: true, values: ["BAJA", "MEDIA", "ALTA"], defaultValue: "MEDIA" },
  { name: "status", label: "Estado", type: "select", required: true, values: ["PENDIENTE", "EN_PROGRESO", "COMPLETADO"], defaultValue: "PENDIENTE" },
  { name: "dueDate", label: "Fecha de vencimiento", type: "date" }
];

const REMINDER_FIELDS = [
  { name: "title", label: "Título", type: "text", required: true, maxLength: 200 },
  { name: "description", label: "Descripción", type: "textarea", maxLength: 500 },
  { name: "categoryId", label: "Categoría", type: "select", required: true, options: "categories" },
  { name: "remindAt", label: "Fecha y hora", type: "datetime-local", required: true },
  { name: "recurrence", label: "Recurrencia", type: "select", values: ["NINGUNA", "DIARIA", "SEMANAL", "MENSUAL"] },
  { name: "taskId", label: "Tarea ligada (opcional)", type: "select", options: "tasks" }
];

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

export function showEntityModal({ type, categories, tasks = [], record = null, defaults = {}, onSave }) {
  const isTask = type === "task";
  const fields = isTask ? TASK_FIELDS : REMINDER_FIELDS;
  const dialog = createDialog();
  const panel = createPanel(dialog, record ? `Editar ${isTask ? "tarea" : "recordatorio"}` : `Nuevo ${isTask ? "tarea" : "recordatorio"}`);
  const form = document.createElement("form");
  form.noValidate = true;
  form.className = "entity-form";

  const errorSummary = document.createElement("div");
  errorSummary.className = "notice notice-error modal-error-summary";
  errorSummary.setAttribute("role", "alert");
  errorSummary.hidden = true;
  form.append(errorSummary);

  const controls = new Map();
  for (const field of fields) {
    const wrapper = document.createElement("div");
    wrapper.className = "form-field";
    const label = document.createElement("label");
    label.htmlFor = `modal-${field.name}`;
    label.textContent = field.label;
    const control = createControl(field, { categories, tasks, record, defaults });
    control.id = `modal-${field.name}`;
    control.name = field.name;
    if (field.required) {
      control.required = true;
      control.setAttribute("aria-required", "true");
    }
    if (field.maxLength) {
      control.maxLength = field.maxLength;
    }
    const fieldError = document.createElement("p");
    fieldError.className = "field-error";
    fieldError.id = `modal-${field.name}-error`;
    fieldError.setAttribute("aria-live", "polite");
    control.setAttribute("aria-describedby", fieldError.id);
    wrapper.append(label, control, fieldError);
    form.append(wrapper);
    controls.set(field.name, { control, fieldError });
  }

  const actions = document.createElement("div");
  actions.className = "modal-actions";
  const cancel = createButton("button button-quiet", "Cancelar");
  cancel.type = "button";
  const save = createButton("button button-primary", record ? "Guardar cambios" : "Crear");
  save.type = "submit";
  actions.append(cancel, save);
  form.append(actions);
  panel.append(form);
  dialog.append(panel);
  document.body.append(dialog);

  cancel.addEventListener("click", () => closeModal(dialog));
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearFormErrors(errorSummary, controls);
    const invalid = [...controls.entries()].find(([name, { control }]) => (
      !control.checkValidity() || (name === "title" && !control.value.trim())
    ));
    if (invalid) {
      const [name, { control, fieldError }] = invalid;
      fieldError.textContent = validationMessage(name, control);
      control.setAttribute("aria-invalid", "true");
      control.focus();
      return;
    }

    const values = Object.fromEntries([...controls.entries()].map(([name, { control }]) => [name, control.value]));
    const payload = isTask
      ? {
          title: values.title.trim(),
          description: values.description.trim() || null,
          categoryId: Number(values.categoryId),
          priority: values.priority,
          status: values.status,
          dueDate: values.dueDate || null
        }
      : {
          title: values.title.trim(),
          description: values.description.trim() || null,
          categoryId: Number(values.categoryId),
          remindAt: values.remindAt ? `${values.remindAt}:00` : "",
          recurrence: values.recurrence || "NINGUNA",
          taskId: values.taskId ? Number(values.taskId) : null
        };

    save.disabled = true;
    cancel.disabled = true;
    try {
      await onSave(payload);
      closeModal(dialog);
    } catch (error) {
      if (error.status === 400) {
        displayServerError(errorSummary, controls, error.message);
      } else {
        errorSummary.textContent = error.message || "No se pudo guardar. Inténtalo de nuevo.";
        errorSummary.hidden = false;
      }
    } finally {
      save.disabled = false;
      cancel.disabled = false;
    }
  });

  openModal(dialog);
  controls.get("title")?.control.focus();
  return dialog;
}

export function showCategoryModal({ onSave }) {
  const dialog = createDialog();
  const panel = createPanel(dialog, "Nueva categoría");
  const form = document.createElement("form");
  form.noValidate = true;
  form.className = "entity-form";
  const errorSummary = document.createElement("div");
  errorSummary.className = "notice notice-error modal-error-summary";
  errorSummary.setAttribute("role", "alert");
  errorSummary.hidden = true;
  form.append(errorSummary);

  const controls = new Map();
  for (const [name, labelText, type] of [
    ["name", "Nombre", "text"],
    ["color", "Color", "color"]
  ]) {
    const wrapper = document.createElement("div");
    wrapper.className = "form-field";
    const label = document.createElement("label");
    label.htmlFor = `modal-category-${name}`;
    label.textContent = labelText;
    const control = document.createElement("input");
    control.id = `modal-category-${name}`;
    control.name = name;
    control.type = type;
    control.required = true;
    control.setAttribute("aria-required", "true");
    if (name === "name") {
      control.maxLength = 50;
      control.autocomplete = "off";
    } else {
      control.value = "#DB2777";
    }
    const fieldError = document.createElement("p");
    fieldError.className = "field-error";
    fieldError.id = `${control.id}-error`;
    fieldError.setAttribute("aria-live", "polite");
    control.setAttribute("aria-describedby", fieldError.id);
    wrapper.append(label, control, fieldError);
    form.append(wrapper);
    controls.set(name, { control, fieldError });
  }

  const actions = document.createElement("div");
  actions.className = "modal-actions";
  const cancel = createButton("button button-quiet", "Cancelar");
  cancel.type = "button";
  const save = createButton("button button-primary", "Crear categoría");
  save.type = "submit";
  actions.append(cancel, save);
  form.append(actions);
  panel.append(form);
  dialog.append(panel);
  document.body.append(dialog);
  cancel.addEventListener("click", () => closeModal(dialog));

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearFormErrors(errorSummary, controls);
    const name = controls.get("name").control.value;
    const invalid = [...controls.entries()].find(([field, { control }]) => (
      !control.checkValidity()
      || (field === "name" && (name !== name.trim() || !name.trim()))
      || (field === "color" && !/^#[0-9A-Fa-f]{6}$/.test(control.value))
    ));
    if (invalid) {
      const [field, { control, fieldError }] = invalid;
      fieldError.textContent = field === "name"
        ? "Escribe un nombre de hasta 50 caracteres, sin espacios al inicio o al final."
        : "Selecciona un color válido.";
      control.setAttribute("aria-invalid", "true");
      control.focus();
      return;
    }

    save.disabled = true;
    cancel.disabled = true;
    try {
      await onSave({ name, color: controls.get("color").control.value.toUpperCase() });
      closeModal(dialog);
    } catch (error) {
      if (error.status === 400) {
        displayServerError(errorSummary, controls, error.message);
      } else {
        errorSummary.textContent = error.message || "No se pudo crear la categoría. Inténtalo de nuevo.";
        errorSummary.hidden = false;
      }
    } finally {
      save.disabled = false;
      cancel.disabled = false;
    }
  });

  openModal(dialog);
  controls.get("name").control.focus();
  return dialog;
}

export function confirmModal({ title, message, confirmLabel = "Eliminar" }) {
  const dialog = createDialog();
  const panel = createPanel(dialog, title);
  const description = document.createElement("p");
  description.className = "modal-description";
  description.textContent = message;
  const actions = document.createElement("div");
  actions.className = "modal-actions";
  const cancel = createButton("button button-quiet", "Cancelar");
  cancel.type = "button";
  const confirm = createButton("button button-danger", confirmLabel);
  confirm.type = "button";
  actions.append(cancel, confirm);
  panel.append(description, actions);
  dialog.append(panel);
  document.body.append(dialog);

  return new Promise((resolve) => {
    let result = false;
    cancel.addEventListener("click", () => closeModal(dialog));
    confirm.addEventListener("click", () => {
      result = true;
      closeModal(dialog);
    });
    dialog.addEventListener("close", () => {
      dialog.remove();
      resolve(result);
    }, { once: true });
    openModal(dialog);
  });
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

function createDialog() {
  const dialog = document.createElement("dialog");
  dialog.className = "entity-dialog";
  dialog.setAttribute("aria-modal", "true");
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      closeModal(dialog);
    }
  });
  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") {
      return;
    }
    const focusable = [...dialog.querySelectorAll("button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled)")];
    if (!focusable.length) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  return dialog;
}

function createPanel(dialog, titleText) {
  const panel = document.createElement("div");
  panel.className = "modal-panel entity-modal-panel";
  const heading = document.createElement("h2");
  heading.id = `modal-title-${Math.random().toString(36).slice(2)}`;
  heading.textContent = titleText;
  dialog.setAttribute("aria-labelledby", heading.id);
  panel.append(heading);
  return panel;
}

function createControl(field, { categories, tasks, record, defaults }) {
  const value = record?.[field.name] ?? defaults[field.name];
  let control;
  if (field.type === "textarea") {
    control = document.createElement("textarea");
    control.rows = 3;
    control.value = value ?? "";
  } else if (field.type === "select") {
    control = document.createElement("select");
    if (field.options === "categories") {
      appendOption(control, "", "Selecciona una categoría");
    } else if (!field.required) {
      appendOption(control, "", "Ninguna");
    }
    const options = field.options === "categories"
      ? categories.map((item) => [item.id, item.name])
      : field.options === "tasks"
        ? tasks.map((item) => [item.id, item.title])
        : field.values.map((value) => [value, value.replaceAll("_", " ")]);
    for (const [value, label] of options) {
      appendOption(control, value, label);
    }
    control.value = value ?? field.defaultValue ?? (field.name === "recurrence" ? "NINGUNA" : "");
  } else {
    control = document.createElement("input");
    control.type = field.type;
    if (field.type === "datetime-local") {
      control.value = value?.slice(0, 16) ?? "";
    } else {
      control.value = value ?? "";
    }
  }
  return control;
}

function appendOption(select, value, text) {
  const option = document.createElement("option");
  option.value = String(value);
  option.textContent = text;
  select.append(option);
}

function createButton(className, text) {
  const button = document.createElement("button");
  button.className = className;
  button.textContent = text;
  return button;
}

function clearFormErrors(summary, controls) {
  summary.textContent = "";
  summary.hidden = true;
  for (const { control, fieldError } of controls.values()) {
    control.removeAttribute("aria-invalid");
    fieldError.textContent = "";
  }
}

function validationMessage(name, control) {
  if (name === "title" && (control.validity.valueMissing || !control.value.trim())) {
    return "El título es obligatorio.";
  }
  if (name === "title" && control.validity.tooLong) {
    return "El título no puede superar 200 caracteres.";
  }
  if (name === "description" && control.validity.tooLong) {
    return "La descripción no puede superar 500 caracteres.";
  }
  if (name === "categoryId" && control.validity.valueMissing) {
    return "Selecciona una categoría.";
  }
  if (name === "remindAt" && control.validity.valueMissing) {
    return "La fecha y hora son obligatorias.";
  }
  return "Revisa este campo.";
}

function displayServerError(summary, controls, message) {
  summary.textContent = message || "Revisa los datos del formulario.";
  summary.hidden = false;
  const lowerMessage = summary.textContent.toLowerCase();
  const fieldAliases = {
    description: ["descrip"],
    name: ["nombre", "categoría"],
    color: ["color"]
  };
  const target = [...controls.entries()].find(([name]) => (
    lowerMessage.includes(name.toLowerCase())
    || (fieldAliases[name] ?? []).some((alias) => lowerMessage.includes(alias))
  ));
  const first = target ?? [...controls.entries()].find(([name]) => ["title", "categoryId", "remindAt", "status", "priority", "taskId"].includes(name));
  if (first) {
    const { control, fieldError } = first[1];
    control.setAttribute("aria-invalid", "true");
    fieldError.textContent = summary.textContent;
    control.focus();
  }
}

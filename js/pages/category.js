import { requireAuth } from "../auth.js";
import { del, get, patch, post, put } from "../api.js";
import { confirmModal, showCategoryModal, showEntityModal } from "../modal.js";
import { applyCategoryColor, formatDate, formatDateTime, setupShell, showToast } from "../ui.js";

const session = requireAuth();
const categorySelect = document.querySelector("[data-category-select]");
const priorityFilter = document.querySelector("[data-priority-filter]");
const taskSearch = document.querySelector("[data-task-search]");
const board = document.querySelector("[data-board]");
const reminderList = document.querySelector("[data-reminder-list]");
const deleteCategoryButton = document.querySelector("[data-delete-category]");
const statuses = ["PENDIENTE", "EN_PROGRESO", "COMPLETADO"];
const statusNames = {
  PENDIENTE: "Pendiente",
  EN_PROGRESO: "En progreso",
  COMPLETADO: "Completada"
};
const recurrenceNames = {
  NINGUNA: "Una vez",
  DIARIA: "Diaria",
  SEMANAL: "Semanal",
  MENSUAL: "Mensual"
};
const state = {
  categories: [],
  selectedCategoryId: null,
  tasks: [],
  allTasks: [],
  reminders: [],
  draggedTaskId: null,
  loadRequest: 0
};

if (session) {
  setupShell(session);
  initializeCategoryPage();
}

async function initializeCategoryPage() {
  categorySelect.addEventListener("change", () => selectCategory(categorySelect.value, true));
  priorityFilter.addEventListener("change", renderBoard);
  taskSearch.addEventListener("input", () => {
    renderBoard();
    renderReminders();
  });
  document.querySelector("[data-new-task]").addEventListener("click", () => openTaskModal());
  document.querySelector("[data-new-reminder]").addEventListener("click", () => openReminderModal());
  document.querySelector("[data-create-category]").addEventListener("click", createCategory);
  deleteCategoryButton.addEventListener("click", deleteCategory);

  board.addEventListener("click", handleTaskAction);
  board.addEventListener("change", handleTaskChange);
  board.addEventListener("dragstart", handleDragStart);
  board.addEventListener("dragend", handleDragEnd);
  board.addEventListener("dragover", handleDragOver);
  board.addEventListener("drop", handleDrop);
  reminderList.addEventListener("click", handleReminderAction);

  window.addEventListener("popstate", () => {
    const requested = new URLSearchParams(window.location.search).get("category");
    selectCategory(requested, false);
  });

  try {
    state.categories = await get("/api/categories");
    if (!state.categories.length) {
      throw new Error("No hay categorías disponibles.");
    }
    for (const category of state.categories) {
      appendCategoryOption(category);
    }
    const requested = new URLSearchParams(window.location.search).get("category");
    const found = state.categories.some((category) => String(category.id) === requested);
    await selectCategory(found ? requested : state.categories[0].id, false);
  } catch (error) {
    board.replaceChildren(createMessage("No se pudieron cargar las categorías.", "empty-message"));
    reminderList.replaceChildren();
    showToast(error.message || "No se pudieron cargar las categorías.", "error");
  }
}

async function selectCategory(value, pushHistory) {
  const category = state.categories.find((item) => String(item.id) === String(value));
  if (!category) {
    return;
  }
  state.selectedCategoryId = category.id;
  categorySelect.value = String(category.id);
  deleteCategoryButton.disabled = category.builtIn !== false;
  const categoryIndicator = document.querySelector("[data-category-indicator]");
  categoryIndicator.textContent = category.name;
  applyCategoryColor(categoryIndicator, category.color);
  deleteCategoryButton.setAttribute(
    "aria-label",
    category.builtIn === false ? `Eliminar categoría ${category.name}` : "Las categorías base no se pueden eliminar"
  );
  document.querySelector("[data-category-description]").textContent = `Tareas y recordatorios de ${category.name}.`;
  const url = new URL(window.location.href);
  url.searchParams.set("category", String(category.id));
  if (pushHistory) {
    window.history.pushState({ categoryId: category.id }, "", url);
  } else if (url.href !== window.location.href) {
    window.history.replaceState({ categoryId: category.id }, "", url);
  }
  await loadCategoryData();
}

function appendCategoryOption(category) {
  const option = document.createElement("option");
  option.value = String(category.id);
  option.textContent = category.name;
  categorySelect.append(option);
}

function createCategory() {
  showCategoryModal({
    onSave: async (payload) => {
      const category = await post("/api/categories", payload);
      state.categories.push(category);
      appendCategoryOption(category);
      showToast("Categoría creada.");
      await selectCategory(category.id, true);
    }
  });
}

async function deleteCategory() {
  const category = state.categories.find((item) => item.id === state.selectedCategoryId);
  if (!category || category.builtIn !== false) {
    return;
  }
  if (!await confirmModal({
    title: "Eliminar categoría",
    message: `¿Quieres eliminar “${category.name}”? Solo se puede eliminar si no tiene tareas ni recordatorios.`
  })) {
    return;
  }
  try {
    await del(`/api/categories/${category.id}`);
    state.categories = state.categories.filter((item) => item.id !== category.id);
    categorySelect.querySelector(`option[value="${category.id}"]`)?.remove();
    showToast("Categoría eliminada.");
    await selectCategory(state.categories[0].id, true);
  } catch (error) {
    showToast(error.message || "No se pudo eliminar la categoría.", "error");
  }
}

async function loadCategoryData() {
  const requestId = ++state.loadRequest;
  board.replaceChildren(createMessage("Cargando tareas…", "loading-message"));
  reminderList.replaceChildren(createMessage("Cargando recordatorios…", "loading-message"));
  try {
    const [tasks, allTasks, reminders] = await Promise.all([
      get("/api/tasks", { categoryId: state.selectedCategoryId }),
      get("/api/tasks"),
      get("/api/reminders", { categoryId: state.selectedCategoryId })
    ]);
    if (requestId !== state.loadRequest) {
      return;
    }
    state.tasks = tasks;
    state.allTasks = allTasks;
    state.reminders = reminders;
    renderBoard();
    renderReminders();
  } catch (error) {
    if (requestId !== state.loadRequest) {
      return;
    }
    board.replaceChildren(createMessage("No se pudieron cargar las tareas.", "empty-message"));
    reminderList.replaceChildren(createMessage("No se pudieron cargar los recordatorios.", "empty-message"));
    showToast(error.message || "No se pudo cargar la categoría.", "error");
  }
}

function filteredTasks() {
  const priority = priorityFilter.value;
  const search = taskSearch.value.trim().toLocaleLowerCase("es");
  return state.tasks.filter((task) => (
    (!priority || task.priority === priority)
    && (!search || task.title.toLocaleLowerCase("es").includes(search))
  ));
}

function renderBoard() {
  const tasks = filteredTasks();
  const columns = document.createDocumentFragment();
  for (const status of statuses) {
    const statusTasks = tasks.filter((task) => task.status === status);
    const column = document.createElement("section");
    column.className = "board-column";
    column.dataset.statusColumn = status;
    column.setAttribute("aria-label", `${statusNames[status]}: ${statusTasks.length} tareas`);
    const header = document.createElement("div");
    header.className = "board-column-header";
    const title = document.createElement("h3");
    title.textContent = statusNames[status];
    const count = document.createElement("span");
    count.className = "badge column-count";
    count.textContent = String(statusTasks.length);
    header.append(title, count);
    column.append(header);

    const cards = document.createElement("div");
    cards.className = "task-card-list";
    if (!statusTasks.length) {
      cards.append(createMessage("No hay tareas coincidentes.", "column-empty"));
    } else {
      for (const task of statusTasks) {
        cards.append(createTaskCard(task));
      }
    }
    column.append(cards);
    columns.append(column);
  }
  board.replaceChildren(columns);
}

function createTaskCard(task) {
  const card = document.createElement("article");
  card.className = "task-card";
  card.draggable = true;
  card.dataset.taskId = String(task.id);
  applyCategoryColor(card, task.categoryColor);

  const title = document.createElement("h4");
  title.textContent = task.title;
  card.append(title);
  if (task.description) {
    const description = document.createElement("p");
    description.className = "task-description";
    description.textContent = task.description;
    card.append(description);
  }
  const badges = document.createElement("div");
  badges.className = "task-badges";
  const priorityClasses = { BAJA: "badge-priority-baja", MEDIA: "badge-priority-media", ALTA: "badge-priority-alta" };
  badges.append(
    createBadge(task.priority, priorityClasses[task.priority] ?? "badge"),
    createBadge(task.categoryName, "badge-category")
  );
  applyCategoryColor(badges.lastElementChild, task.categoryColor);
  if (task.status === "COMPLETADO") {
    badges.append(createBadge(
      task.closureReason === "TIME_EXPIRED" ? "Cerrada por vencimiento" : "Finalizada por ti",
      task.closureReason === "TIME_EXPIRED" ? "badge history-closure-expired" : "badge history-closure-user"
    ));
  }
  card.append(badges);

  const dueDate = document.createElement("p");
  dueDate.className = "task-due-date";
  if (task.status !== "COMPLETADO" && task.dueDate && task.dueDate < localToday()) {
    dueDate.classList.add("is-overdue");
  }
  dueDate.textContent = `Vence: ${formatDate(task.dueDate)}`;
  card.append(dueDate);

  const actions = document.createElement("div");
  actions.className = "task-card-actions";
  actions.append(
    createActionButton("Editar", "edit-task", task.id, task.title),
    createActionButton("Eliminar", "delete-task", task.id, task.title)
  );
  card.append(actions);

  const moveLabel = document.createElement("label");
  moveLabel.className = "task-move-control";
  moveLabel.textContent = "Mover a…";
  const moveSelect = document.createElement("select");
  moveSelect.dataset.moveTask = "";
  moveSelect.dataset.taskId = String(task.id);
  moveSelect.setAttribute("aria-label", `Mover ${task.title} a otra columna`);
  for (const status of statuses) {
    const option = document.createElement("option");
    option.value = status;
    option.textContent = statusNames[status];
    option.selected = task.status === status;
    moveSelect.append(option);
  }
  moveLabel.append(moveSelect);
  card.append(moveLabel);
  return card;
}

function renderReminders() {
  const search = taskSearch.value.trim().toLocaleLowerCase("es");
  const reminders = state.reminders
    .filter((reminder) => !search || reminder.title.toLocaleLowerCase("es").includes(search))
    .sort((a, b) => a.remindAt.localeCompare(b.remindAt));
  if (!reminders.length) {
    reminderList.replaceChildren(createMessage(
      search ? "No hay recordatorios que coincidan con la búsqueda." : "No hay recordatorios en esta categoría.",
      "empty-message"
    ));
    return;
  }
  const rows = document.createDocumentFragment();
  for (const reminder of reminders) {
    const row = document.createElement("article");
    row.className = "reminder-row";
    const content = document.createElement("div");
    content.className = "reminder-content";
    const title = document.createElement("h3");
    title.textContent = reminder.title;
    const meta = document.createElement("div");
    meta.className = "reminder-meta";
    const category = createBadge(reminder.categoryName, "badge-category");
    applyCategoryColor(category, reminder.categoryColor);
    meta.append(
      category,
      createBadge(recurrenceNames[reminder.recurrence] ?? reminder.recurrence, "badge"),
      createBadge(reminder.active ? "Activo" : "Pausado", reminder.active ? "badge" : "reminder-paused-badge")
    );
    const time = document.createElement("p");
    time.className = "reminder-date";
    time.textContent = formatDateTime(reminder.remindAt);
    content.append(title, meta, time);

    const actions = document.createElement("div");
    actions.className = "reminder-actions";
    actions.append(
      createActionButton("Editar", "edit-reminder", reminder.id, reminder.title),
      createActionButton(reminder.active ? "Pausar" : "Reanudar", reminder.active ? "pause-reminder" : "resume-reminder", reminder.id, reminder.title),
      createActionButton("Eliminar", "delete-reminder", reminder.id, reminder.title)
    );
    row.append(content, actions);
    rows.append(row);
  }
  reminderList.replaceChildren(rows);
}

function openTaskModal(task = null) {
  showEntityModal({
    type: "task",
    categories: state.categories,
    record: task,
    defaults: task ? {} : { categoryId: state.selectedCategoryId },
    onSave: async (payload) => {
      if (task) {
        await put(`/api/tasks/${task.id}`, payload);
        showToast("Tarea actualizada.");
      } else {
        await post("/api/tasks", payload);
        showToast("Tarea creada.");
      }
      await loadCategoryData();
    }
  });
}

function openReminderModal(reminder = null) {
  showEntityModal({
    type: "reminder",
    categories: state.categories,
    tasks: state.allTasks,
    record: reminder,
    defaults: reminder ? {} : { categoryId: state.selectedCategoryId },
    onSave: async (payload) => {
      if (reminder) {
        await put(`/api/reminders/${reminder.id}`, payload);
        showToast("Recordatorio actualizado.");
      } else {
        await post("/api/reminders", payload);
        showToast("Recordatorio creado.");
      }
      await loadCategoryData();
    }
  });
}

async function handleTaskAction(event) {
  const button = event.target.closest("[data-action]");
  if (!button) {
    return;
  }
  const task = state.tasks.find((item) => item.id === Number(button.dataset.id));
  if (!task) {
    return;
  }
  if (button.dataset.action === "edit-task") {
    openTaskModal(task);
  } else if (button.dataset.action === "delete-task") {
    if (await confirmModal({
      title: "Eliminar tarea",
      message: `¿Quieres eliminar “${task.title}”? Esta acción no se puede deshacer.`
    })) {
      try {
        await del(`/api/tasks/${task.id}`);
        showToast("Tarea eliminada.");
        await loadCategoryData();
      } catch (error) {
        showToast(error.message || "No se pudo eliminar la tarea.", "error");
      }
    }
  }
}

async function handleTaskChange(event) {
  const select = event.target.closest("[data-move-task]");
  if (select) {
    await moveTask(Number(select.dataset.taskId), select.value);
  }
}

async function handleReminderAction(event) {
  const button = event.target.closest("[data-action]");
  if (!button) {
    return;
  }
  const reminder = state.reminders.find((item) => item.id === Number(button.dataset.id));
  if (!reminder) {
    return;
  }
  const action = button.dataset.action;
  if (action === "edit-reminder") {
    openReminderModal(reminder);
  } else if (action === "pause-reminder" || action === "resume-reminder") {
    try {
      await patch(`/api/reminders/${reminder.id}/${reminder.active ? "pause" : "resume"}`);
      showToast(reminder.active ? "Recordatorio pausado." : "Recordatorio reanudado.");
      await loadCategoryData();
    } catch (error) {
      showToast(error.message || "No se pudo actualizar el recordatorio.", "error");
    }
  } else if (action === "delete-reminder") {
    if (await confirmModal({
      title: "Eliminar recordatorio",
      message: `¿Quieres eliminar “${reminder.title}”? Esta acción no se puede deshacer.`
    })) {
      try {
        await del(`/api/reminders/${reminder.id}`);
        showToast("Recordatorio eliminado.");
        await loadCategoryData();
      } catch (error) {
        showToast(error.message || "No se pudo eliminar el recordatorio.", "error");
      }
    }
  }
}

function handleDragStart(event) {
  const card = event.target.closest("[data-task-id]");
  if (!card) {
    return;
  }
  state.draggedTaskId = Number(card.dataset.taskId);
  card.classList.add("is-dragging");
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", String(state.draggedTaskId));
}

function handleDragEnd(event) {
  event.target.closest("[data-task-id]")?.classList.remove("is-dragging");
  board.querySelectorAll(".is-drop-target").forEach((column) => column.classList.remove("is-drop-target"));
  state.draggedTaskId = null;
}

function handleDragOver(event) {
  const column = event.target.closest("[data-status-column]");
  if (!column || state.draggedTaskId === null) {
    return;
  }
  event.preventDefault();
  event.dataTransfer.dropEffect = "move";
  column.classList.add("is-drop-target");
}

async function handleDrop(event) {
  const column = event.target.closest("[data-status-column]");
  if (!column || state.draggedTaskId === null) {
    return;
  }
  event.preventDefault();
  const taskId = Number(event.dataTransfer.getData("text/plain")) || state.draggedTaskId;
  column.classList.remove("is-drop-target");
  await moveTask(taskId, column.dataset.statusColumn);
}

async function moveTask(taskId, status) {
  const task = state.tasks.find((item) => item.id === taskId);
  if (!task || !statuses.includes(status) || task.status === status) {
    renderBoard();
    return;
  }
  const previous = task.status;
  task.status = status;
  renderBoard();
  try {
    const updated = await patch(`/api/tasks/${taskId}/status`, { status });
    Object.assign(task, updated);
    showToast(`Tarea movida a ${statusNames[status].toLowerCase()}.`);
    renderBoard();
  } catch (error) {
    task.status = previous;
    renderBoard();
    showToast(error.message || "No se pudo mover la tarea.", "error");
  }
}

function createBadge(text, className) {
  const badge = document.createElement("span");
  badge.className = className;
  badge.textContent = text;
  return badge;
}

function createActionButton(text, action, id, label) {
  const button = document.createElement("button");
  button.className = "button button-quiet button-small";
  button.type = "button";
  button.dataset.action = action;
  button.dataset.id = String(id);
  button.textContent = text;
  button.setAttribute("aria-label", `${text}: ${label}`);
  return button;
}

function createMessage(text, className) {
  const message = document.createElement("p");
  message.className = className;
  message.textContent = text;
  return message;
}

function localToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

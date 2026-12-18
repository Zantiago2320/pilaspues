import { requireAuth } from "../auth.js";
import { del, get, patch, post, put } from "../api.js";
import { confirmModal, showEntityModal } from "../modal.js";
import { applyCategoryColor, formatDate, formatDateTime, setupShell, showToast } from "../ui.js";

const session = requireAuth();
const board = document.querySelector("[data-board]");
const reminderList = document.querySelector("[data-reminder-list]");
const reminderFilter = document.querySelector("[data-reminder-filter]");
const newTaskButton = document.querySelector("[data-new-task]");
const newReminderButton = document.querySelector("[data-new-reminder]");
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
  tasks: [],
  reminders: [],
  activeReminderCount: 0,
  draggedTaskId: null
};

if (session) {
  setupShell(session);
  initializeDashboard();
}

async function initializeDashboard() {
  newTaskButton.addEventListener("click", () => openTaskModal());
  newReminderButton.addEventListener("click", () => openReminderModal());
  reminderFilter.addEventListener("change", loadDashboard);

  board.addEventListener("click", handleBoardClick);
  board.addEventListener("change", handleBoardChange);
  board.addEventListener("dragstart", handleDragStart);
  board.addEventListener("dragend", handleDragEnd);
  board.addEventListener("dragover", handleDragOver);
  board.addEventListener("drop", handleDrop);
  reminderList.addEventListener("click", handleReminderClick);

  await loadDashboard();
}

async function loadDashboard() {
  setLoading();
  try {
    const active = reminderFilter.value === "true";
    const remindersRequest = get("/api/reminders", { active });
    const activeRemindersRequest = active ? remindersRequest : get("/api/reminders", { active: true });
    const [categories, tasks, reminders, activeReminders] = await Promise.all([
      get("/api/categories"),
      get("/api/tasks"),
      remindersRequest,
      activeRemindersRequest
    ]);
    state.categories = categories;
    state.tasks = tasks;
    state.reminders = reminders;
    state.activeReminderCount = activeReminders.length;
    renderSummary();
    renderBoard();
    renderReminders(active);
    newTaskButton.disabled = categories.length === 0;
    newReminderButton.disabled = categories.length === 0;
  } catch (error) {
    board.replaceChildren(createMessage("No se pudieron cargar las tareas. Inténtalo de nuevo.", "empty-message"));
    reminderList.replaceChildren(createMessage("No se pudieron cargar los recordatorios. Inténtalo de nuevo.", "empty-message"));
    showToast(error.message || "No se pudo cargar el inicio.", "error");
  }
}

function setLoading() {
  newTaskButton.disabled = true;
  newReminderButton.disabled = true;
  board.replaceChildren(createMessage("Cargando tareas…", "loading-message"));
  reminderList.replaceChildren(createMessage("Cargando recordatorios…", "loading-message"));
}

function renderSummary() {
  const counts = {
    PENDIENTE: 0,
    EN_PROGRESO: 0,
    COMPLETADO: 0,
    overdue: 0
  };
  const today = localToday();
  for (const task of state.tasks) {
    counts[task.status] += 1;
    if (task.status !== "COMPLETADO" && task.dueDate && task.dueDate < today) {
      counts.overdue += 1;
    }
  }

  for (const [key, count] of Object.entries(counts)) {
    document.querySelector(`[data-summary="${key}"]`).textContent = String(count);
  }
  document.querySelector('[data-summary="activeReminders"]').textContent = String(state.activeReminderCount);
}

function renderBoard() {
  const columns = document.createDocumentFragment();
  for (const status of ["PENDIENTE", "EN_PROGRESO", "COMPLETADO"]) {
    const tasks = state.tasks.filter((task) => task.status === status);
    const column = document.createElement("section");
    column.className = "board-column";
    column.dataset.statusColumn = status;
    column.setAttribute("aria-label", `${statusNames[status]}: ${tasks.length} tareas`);
    const heading = document.createElement("div");
    heading.className = "board-column-header";
    const title = document.createElement("h3");
    title.textContent = statusNames[status];
    const count = document.createElement("span");
    count.className = "badge column-count";
    count.textContent = String(tasks.length);
    heading.append(title, count);
    column.append(heading);

    const cards = document.createElement("div");
    cards.className = "task-card-list";
    if (tasks.length === 0) {
      cards.append(createMessage("No hay tareas en esta columna.", "column-empty"));
    } else {
      for (const task of tasks) {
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
  const priority = createBadge(task.priority, priorityClasses[task.priority] ?? "badge");
  const category = createBadge(task.categoryName, "badge-category");
  applyCategoryColor(card, task.categoryColor);
  applyCategoryColor(category, task.categoryColor);
  badges.append(priority, category);
  if (task.status === "COMPLETADO") {
    badges.append(createBadge(
      task.closureReason === "TIME_EXPIRED" ? "Cerrada por vencimiento" : "Finalizada por ti",
      task.closureReason === "TIME_EXPIRED" ? "badge history-closure-expired" : "badge history-closure-user"
    ));
  }
  card.append(badges);

  const dueDate = document.createElement("p");
  dueDate.className = "task-due-date";
  const isOverdue = task.status !== "COMPLETADO" && task.dueDate && task.dueDate < localToday();
  if (isOverdue) {
    dueDate.classList.add("is-overdue");
  }
  dueDate.textContent = `Vence: ${formatDate(task.dueDate)}`;
  card.append(dueDate);

  const actions = document.createElement("div");
  actions.className = "task-card-actions";
  actions.append(
    createActionButton("Editar", "edit-task", task.id),
    createActionButton("Eliminar", "delete-task", task.id)
  );
  card.append(actions);

  const moveLabel = document.createElement("label");
  moveLabel.className = "task-move-control";
  moveLabel.textContent = "Mover a…";
  const moveSelect = document.createElement("select");
  moveSelect.dataset.moveTask = "";
  moveSelect.dataset.taskId = String(task.id);
  moveSelect.setAttribute("aria-label", `Mover ${task.title} a otra columna`);
  for (const status of ["PENDIENTE", "EN_PROGRESO", "COMPLETADO"]) {
    const option = document.createElement("option");
    option.value = status;
    option.textContent = statusNames[status];
    option.selected = status === task.status;
    moveSelect.append(option);
  }
  moveLabel.append(moveSelect);
  card.append(moveLabel);
  return card;
}

function renderReminders(active) {
  const reminders = [...state.reminders].sort((a, b) => a.remindAt.localeCompare(b.remindAt));
  if (!reminders.length) {
    const message = active
      ? "No tienes recordatorios activos. Crea uno para que no se te pase nada."
      : "No hay recordatorios pausados.";
    reminderList.replaceChildren(createMessage(message, "empty-message"));
    return;
  }

  const list = document.createDocumentFragment();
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
      createBadge(recurrenceNames[reminder.recurrence] ?? reminder.recurrence, "badge")
    );
    const time = document.createElement("p");
    time.className = "reminder-date";
    time.textContent = formatDateTime(reminder.remindAt);
    content.append(title, meta, time);

    const actions = document.createElement("div");
    actions.className = "reminder-actions";
    actions.append(
      createActionButton("Editar", "edit-reminder", reminder.id),
      createActionButton(active ? "Pausar" : "Reanudar", active ? "pause-reminder" : "resume-reminder", reminder.id),
      createActionButton("Eliminar", "delete-reminder", reminder.id)
    );
    row.append(content, actions);
    list.append(row);
  }
  reminderList.replaceChildren(list);
}

function createMessage(text, className) {
  const message = document.createElement("p");
  message.className = className;
  message.textContent = text;
  return message;
}

function createBadge(text, className) {
  const badge = document.createElement("span");
  badge.className = className;
  badge.textContent = text;
  return badge;
}

function createActionButton(text, action, id) {
  const button = document.createElement("button");
  button.className = "button button-quiet button-small";
  button.type = "button";
  button.dataset.action = action;
  button.dataset.id = String(id);
  button.textContent = text;
  return button;
}

function openTaskModal(task = null) {
  showEntityModal({
    type: "task",
    categories: state.categories,
    record: task,
    onSave: async (payload) => {
      if (task) {
        await put(`/api/tasks/${task.id}`, payload);
        showToast("Tarea actualizada.");
      } else {
        await post("/api/tasks", payload);
        showToast("Tarea creada.");
      }
      await loadDashboard();
    }
  });
}

function openReminderModal(reminder = null) {
  showEntityModal({
    type: "reminder",
    categories: state.categories,
    tasks: state.tasks,
    record: reminder,
    onSave: async (payload) => {
      if (reminder) {
        await put(`/api/reminders/${reminder.id}`, payload);
        showToast("Recordatorio actualizado.");
      } else {
        await post("/api/reminders", payload);
        showToast("Recordatorio creado.");
      }
      await loadDashboard();
    }
  });
}

async function handleBoardClick(event) {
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
    const confirmed = await confirmModal({
      title: "Eliminar tarea",
      message: `¿Quieres eliminar “${task.title}”? Esta acción no se puede deshacer.`
    });
    if (confirmed) {
      try {
        await del(`/api/tasks/${task.id}`);
        showToast("Tarea eliminada.");
        await loadDashboard();
      } catch (error) {
        showToast(error.message || "No se pudo eliminar la tarea.", "error");
      }
    }
  }
}

async function handleBoardChange(event) {
  const select = event.target.closest("[data-move-task]");
  if (!select) {
    return;
  }
  await moveTask(Number(select.dataset.taskId), select.value);
}

async function handleReminderClick(event) {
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
      await patch(`/api/reminders/${reminder.id}/${action === "pause-reminder" ? "pause" : "resume"}`);
      showToast(action === "pause-reminder" ? "Recordatorio pausado." : "Recordatorio reanudado.");
      await loadDashboard();
    } catch (error) {
      showToast(error.message || "No se pudo actualizar el recordatorio.", "error");
    }
  } else if (action === "delete-reminder") {
    const confirmed = await confirmModal({
      title: "Eliminar recordatorio",
      message: `¿Quieres eliminar “${reminder.title}”? Esta acción no se puede deshacer.`
    });
    if (confirmed) {
      try {
        await del(`/api/reminders/${reminder.id}`);
        showToast("Recordatorio eliminado.");
        await loadDashboard();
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
  if (!task || !status || task.status === status) {
    renderBoard();
    return;
  }
  const previousStatus = task.status;
  task.status = status;
  renderSummary();
  renderBoard();
  try {
    const updated = await patch(`/api/tasks/${taskId}/status`, { status });
    Object.assign(task, updated);
    showToast(`Tarea movida a ${statusNames[status].toLowerCase()}.`);
    renderSummary();
    renderBoard();
  } catch (error) {
    task.status = previousStatus;
    renderSummary();
    renderBoard();
    showToast(error.message || "No se pudo mover la tarea.", "error");
  }
}

function localToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

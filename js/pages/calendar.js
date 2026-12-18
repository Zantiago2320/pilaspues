import { requireAuth } from "../auth.js";
import { get, post, put } from "../api.js";
import { showEntityModal } from "../modal.js";
import { applyCategoryColor, setupShell, showToast } from "../ui.js";

const session = requireAuth();
const calendarElement = document.getElementById("calendar");
const categoryFilter = document.querySelector("[data-calendar-category]");
const showTasksControl = document.querySelector("[data-show-tasks]");
const showRemindersControl = document.querySelector("[data-show-reminders]");
const state = {
  categories: [],
  calendar: null
};

if (session) {
  setupShell(session);
  initializeCalendar();
}

async function initializeCalendar() {
  try {
    state.categories = await get("/api/categories");
    for (const category of state.categories) {
      const option = document.createElement("option");
      option.value = String(category.id);
      option.textContent = category.name;
      categoryFilter.append(option);
    }

    categoryFilter.addEventListener("change", () => {
      updateCategoryPreview();
      state.calendar.refetchEvents();
    });
    showTasksControl.addEventListener("change", () => state.calendar.refetchEvents());
    showRemindersControl.addEventListener("change", () => state.calendar.refetchEvents());
    document.querySelector("[data-new-calendar-task]").addEventListener("click", () => {
      const defaults = categoryFilter.value ? { categoryId: Number(categoryFilter.value) } : {};
      openTaskModal(null, defaults);
    });
    document.querySelector("[data-new-calendar-reminder]").addEventListener("click", () => {
      const defaults = categoryFilter.value ? { categoryId: Number(categoryFilter.value) } : {};
      openReminderModal(null, defaults);
    });

    if (!window.FullCalendar?.Calendar) {
      throw new Error("No se pudo cargar FullCalendar. Comprueba tu conexión e inténtalo de nuevo.");
    }
    const isMobile = window.matchMedia("(max-width: 720px)").matches;
    state.calendar = new window.FullCalendar.Calendar(calendarElement, {
      locale: "es",
      firstDay: 1,
      initialView: isMobile ? "listMonth" : "dayGridMonth",
      height: "auto",
      nowIndicator: true,
      dayMaxEvents: true,
      headerToolbar: {
        left: "prev,next today",
        center: "title",
        right: "dayGridMonth,timeGridWeek,listMonth"
      },
      buttonText: {
        today: "Hoy",
        month: "Mes",
        week: "Semana",
        list: "Lista"
      },
      events: fetchEvents,
      eventContent: renderEventContent,
      eventClick: handleEventClick,
      dateClick: handleDateClick,
      windowResize: (info) => {
        if (window.matchMedia("(max-width: 720px)").matches && info.view.type !== "listMonth") {
          info.view.calendar.changeView("listMonth");
        }
      }
    });
    state.calendar.render();
    updateCategoryPreview();
  } catch (error) {
    calendarElement.textContent = error.message || "No se pudo iniciar el calendario.";
    showToast(error.message || "No se pudo cargar el calendario.", "error");
  }
}

async function fetchEvents(fetchInfo, successCallback, failureCallback) {
  try {
    const categoryId = categoryFilter.value;
    const query = categoryId ? { categoryId } : {};
    const requests = [];
    if (showTasksControl.checked) {
      requests.push(get("/api/tasks", {
        ...query,
        from: fetchInfo.startStr.slice(0, 10),
        to: localDate(addDays(fetchInfo.end, -1))
      }));
    } else {
      requests.push(Promise.resolve([]));
    }
    if (showRemindersControl.checked) {
      requests.push(get("/api/reminders", query));
    } else {
      requests.push(Promise.resolve([]));
    }
    const [tasks, reminders] = await Promise.all(requests);
    successCallback([
      ...tasks.filter((task) => task.dueDate).map(taskEvent),
      ...reminders.flatMap((reminder) => reminderEvents(reminder, fetchInfo.start, fetchInfo.end))
    ]);
  } catch (error) {
    failureCallback(error);
    showToast(error.message || "No se pudieron cargar los eventos.", "error");
  }
}

function taskEvent(task) {
  const closureLabel = task.closureReason === "TIME_EXPIRED"
    ? "Cerrada por vencimiento"
    : task.closureReason === "USER_COMPLETED"
      ? "Finalizada por ti"
      : "";
  return {
    id: `task-${task.id}`,
    title: closureLabel ? `${closureLabel}: ${task.title}` : task.title,
    start: task.dueDate,
    allDay: true,
    color: task.categoryColor,
    classNames: ["calendar-event", "calendar-task-event", categoryClass(task.categoryId)],
    extendedProps: { kind: "task", record: task }
  };
}

function updateCategoryPreview() {
  const preview = document.querySelector("[data-calendar-category-preview]");
  const category = state.categories.find((item) => String(item.id) === categoryFilter.value);
  preview.textContent = category?.name ?? "Todas las categorías";
  applyCategoryColor(preview, category?.color);
}

function reminderEvents(reminder, rangeStart, rangeEnd) {
  const anchor = parseLocalDateTime(reminder.remindAt);
  if (!anchor) {
    return [];
  }
  const recurrence = reminder.recurrence;
  const matches = [];
  let occurrence = new Date(anchor.getTime());
  if (recurrence === "DIARIA") {
    const dayDifference = Math.floor((utcDay(rangeStart) - utcDay(anchor)) / 86400000);
    occurrence.setDate(occurrence.getDate() + Math.max(0, dayDifference));
    while (occurrence < rangeStart) {
      occurrence.setDate(occurrence.getDate() + 1);
    }
  } else if (recurrence === "SEMANAL") {
    const dayDifference = Math.floor((utcDay(rangeStart) - utcDay(anchor)) / 86400000);
    occurrence.setDate(occurrence.getDate() + Math.max(0, Math.floor(dayDifference / 7) * 7));
    while (occurrence < rangeStart) {
      occurrence.setDate(occurrence.getDate() + 7);
    }
  } else if (recurrence === "MENSUAL") {
    const monthDifference = (rangeStart.getFullYear() - anchor.getFullYear()) * 12
      + rangeStart.getMonth() - anchor.getMonth();
    occurrence = addMonths(anchor, Math.max(0, monthDifference));
    while (occurrence < rangeStart) {
      occurrence = addMonths(occurrence, 1, anchor.getDate());
    }
  }

  while (occurrence < rangeEnd) {
    if (occurrence >= rangeStart) {
      const start = localDateTime(occurrence);
      matches.push({
        id: `reminder-${reminder.id}-${start}`,
        title: reminder.title,
        start,
        allDay: false,
        color: reminder.categoryColor,
        classNames: ["calendar-event", "calendar-reminder-event", categoryClass(reminder.categoryId)],
        extendedProps: { kind: "reminder", record: reminder, occurrence: start }
      });
    }
    if (recurrence === "DIARIA") {
      occurrence.setDate(occurrence.getDate() + 1);
    } else if (recurrence === "SEMANAL") {
      occurrence.setDate(occurrence.getDate() + 7);
    } else if (recurrence === "MENSUAL") {
      occurrence = addMonths(occurrence, 1, anchor.getDate());
    } else {
      break;
    }
  }
  return matches;
}

function renderEventContent(info) {
  const wrapper = document.createElement("span");
  wrapper.className = "calendar-event-content";
  const marker = document.createElement("span");
  marker.className = "calendar-event-marker";
  marker.setAttribute("aria-hidden", "true");
  const isTask = info.event.extendedProps.kind === "task";
  marker.textContent = isTask ? "✓" : "◷";
  const title = document.createElement("span");
  title.className = "calendar-event-title";
  title.textContent = info.event.title;
  wrapper.append(marker, title);
  return { domNodes: [wrapper] };
}

function handleEventClick(info) {
  const { kind, record } = info.event.extendedProps;
  if (kind === "task") {
    openTaskModal(record);
  } else if (kind === "reminder") {
    openReminderModal(record);
  }
}

function handleDateClick(info) {
  const selectedCategory = categoryFilter.value ? Number(categoryFilter.value) : null;
  if (info.allDay) {
    openTaskModal(null, {
      dueDate: info.dateStr.slice(0, 10),
      ...(selectedCategory ? { categoryId: selectedCategory } : {})
    });
    return;
  }
  openReminderModal(null, {
    remindAt: toLocalDateTimeValue(info.date),
    ...(selectedCategory ? { categoryId: selectedCategory } : {})
  });
}

function openTaskModal(task = null, defaults = {}) {
  showEntityModal({
    type: "task",
    categories: state.categories,
    record: task,
    defaults,
    onSave: async (payload) => {
      if (task) {
        await put(`/api/tasks/${task.id}`, payload);
        showToast("Tarea actualizada.");
      } else {
        await post("/api/tasks", payload);
        showToast("Tarea creada.");
      }
      state.calendar.refetchEvents();
    }
  });
}

async function openReminderModal(reminder = null, defaults = {}) {
  try {
    const tasks = await get("/api/tasks");
    showEntityModal({
      type: "reminder",
      categories: state.categories,
      tasks,
      record: reminder,
      defaults,
      onSave: async (payload) => {
        if (reminder) {
          await put(`/api/reminders/${reminder.id}`, payload);
          showToast("Recordatorio actualizado.");
        } else {
          await post("/api/reminders", payload);
          showToast("Recordatorio creado.");
        }
        state.calendar.refetchEvents();
      }
    });
  } catch (error) {
    showToast(error.message || "No se pudieron cargar las tareas para el recordatorio.", "error");
  }
}

function categoryClass(categoryId) {
  return `calendar-category-${categoryId}`;
}

function parseLocalDateTime(value) {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})$/);
  if (!match) {
    return null;
  }
  const [, year, month, day, hour, minute, second] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second));
  return Number.isNaN(date.getTime()) ? null : date;
}

function addMonths(date, amount, preferredDay = date.getDate()) {
  const year = date.getFullYear();
  const month = date.getMonth() + amount;
  const monthEnd = new Date(year, month + 1, 0).getDate();
  return new Date(
    year,
    month,
    Math.min(preferredDay, monthEnd),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds()
  );
}

function utcDay(date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date, amount) {
  const result = new Date(date.getTime());
  result.setDate(result.getDate() + amount);
  return result;
}

function localDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function localDateTime(date) {
  return `${localDate(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function toLocalDateTimeValue(date) {
  return `${localDateTime(date).slice(0, 16)}`;
}

function pad(value) {
  return String(value).padStart(2, "0");
}

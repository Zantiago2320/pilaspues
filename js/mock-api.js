import { SESSION_KEYS } from "./config.js";

const STORAGE_KEYS = Object.freeze({
  users: "pilaspues_users",
  categories: "pilaspues_categories",
  tasks: "pilaspues_tasks",
  reminders: "pilaspues_reminders",
  counters: "pilaspues_id_counter"
});

const CATEGORIES = [
  { id: 1, name: "Trabajo", color: "#4F46E5", builtIn: true },
  { id: 2, name: "Vida General", color: "#16A34A", builtIn: true },
  { id: 3, name: "Personal / Estudio", color: "#EA580C", builtIn: true }
];
const TASK_STATUSES = ["PENDIENTE", "EN_PROGRESO", "COMPLETADO"];
const TASK_PRIORITIES = ["BAJA", "MEDIA", "ALTA"];
const RECURRENCES = ["NINGUNA", "DIARIA", "SEMANAL", "MENSUAL"];

const SEED_USERS = [
  { id: 1, fullName: "Usuario Demo", email: "usuario@demo.com", password: "Usuario123*", role: "USER" },
  { id: 2, fullName: "Administrador Demo", email: "admin@demo.com", password: "Admin123*", role: "ADMIN" }
];

function localDate(offsetDays = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}

function localDateTime(offsetHours = 0) {
  const date = new Date();
  date.setHours(date.getHours() + offsetHours, 0, 0, 0);
  return `${localDateFromDate(date)}T${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}:${String(date.getSeconds()).padStart(2, "0")}`;
}

function localDateFromDate(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}

function seedTasks() {
  const rows = [
    ["Preparar informe semanal", "Consolidar avances y pendientes del equipo.", "PENDIENTE", "ALTA", 2, 1],
    ["Revisar propuesta del cliente", "Leer la propuesta y anotar observaciones.", "EN_PROGRESO", "MEDIA", 1, 1],
    ["Organizar archivos del proyecto", "Ordenar documentos compartidos por versión.", "COMPLETADO", "BAJA", 0, 1],
    ["Planificar reunión de equipo", "Definir agenda y confirmar participantes.", "PENDIENTE", "MEDIA", 5, 1],
    ["Pagar servicio de internet", "Revisar la factura y realizar el pago mensual.", "PENDIENTE", "ALTA", 3, 2],
    ["Comprar mercado", "Preparar la lista de compras para la semana.", "EN_PROGRESO", "BAJA", 1, 2],
    ["Agendar cita médica", "Confirmar disponibilidad para control general.", "COMPLETADO", "MEDIA", -1, 2],
    ["Organizar espacio de trabajo", "Guardar materiales y despejar el escritorio.", "PENDIENTE", "BAJA", 7, 2],
    ["Estudiar fundamentos de Spring", "Repasar inyección de dependencias y controladores.", "EN_PROGRESO", "ALTA", 2, 3],
    ["Terminar ejercicio de bases de datos", "Completar consultas y validar relaciones.", "PENDIENTE", "MEDIA", 4, 3],
    ["Leer capítulo de seguridad web", "Tomar notas de autenticación y autorización.", "COMPLETADO", "BAJA", -2, 3],
    ["Preparar presentación del curso", "Crear diapositivas para la próxima exposición.", "PENDIENTE", "ALTA", 6, 3]
  ];
  const now = localDateTime();
  return rows.map(([title, description, status, priority, dueOffset, categoryId], index) => ({
    id: index + 1,
    title,
    description,
    status,
    priority,
    dueDate: localDate(dueOffset),
    completedAt: status === "COMPLETADO" ? now : null,
    closureReason: status === "COMPLETADO" ? "USER_COMPLETED" : null,
    categoryId,
    userId: 1,
    createdAt: now,
    updatedAt: now
  }));
}

function seedReminders() {
  const rows = [
    ["Enviar informe semanal", "Recordatorio para compartir el informe con el equipo.", 24, "NINGUNA", 1, 1],
    ["Revisar propuesta", "Reservar un espacio para terminar la revisión.", 4, "NINGUNA", 1, 2],
    ["Reunión de seguimiento", "Revisar avances y próximos pasos.", 72, "SEMANAL", 1, 4],
    ["Pagar factura de internet", "Verificar que el pago quede confirmado.", 48, "MENSUAL", 2, 5],
    ["Comprar productos de la semana", "Consultar la lista antes de salir.", 24, "SEMANAL", 2, 6],
    ["Hacer pausa y estiramientos", "Tomar una pausa breve durante el día.", 5, "DIARIA", 2, null],
    ["Repasar Spring", "Practicar los conceptos revisados en clase.", 6, "DIARIA", 3, 9],
    ["Entregar ejercicio de bases de datos", "Confirmar la entrega antes de la fecha límite.", 72, "NINGUNA", 3, 10],
    ["Preparar exposición", "Revisar diapositivas y practicar la presentación.", 120, "NINGUNA", 3, 12]
  ];
  const now = localDateTime();
  return rows.map(([title, description, hoursOffset, recurrence, categoryId, taskId], index) => ({
    id: index + 1,
    title,
    description,
    remindAt: localDateTime(hoursOffset),
    active: true,
    recurrence,
    categoryId,
    userId: 1,
    taskId,
    createdAt: now,
    updatedAt: now
  }));
}

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    throw new Error("No se pudieron leer los datos guardados en el navegador.", { cause: error });
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    throw new Error("No se pudieron guardar los datos en el navegador.", { cause: error });
  }
}

function readJson(key) {
  const value = readStorage(key);
  if (value === null) {
    return null;
  }
  try {
    return JSON.parse(value);
  } catch (error) {
    throw new Error(`Los datos guardados (${key}) no son válidos. Restablece los datos de ejemplo.`, { cause: error });
  }
}

function ensureSeeded() {
  if (readStorage(STORAGE_KEYS.users) === null) {
    writeStorage(STORAGE_KEYS.users, SEED_USERS);
  }
  if (readStorage(STORAGE_KEYS.tasks) === null) {
    writeStorage(STORAGE_KEYS.tasks, seedTasks());
  }
  if (readStorage(STORAGE_KEYS.reminders) === null) {
    writeStorage(STORAGE_KEYS.reminders, seedReminders());
  }
  if (readStorage(STORAGE_KEYS.categories) === null) {
    writeStorage(STORAGE_KEYS.categories, []);
  }
  const largestCategoryId = loadCollection(STORAGE_KEYS.categories)
    .reduce((largest, category) => Math.max(largest, Number(category.id) || 0), 3);
  if (readStorage(STORAGE_KEYS.counters) === null) {
    writeStorage(STORAGE_KEYS.counters, { user: 2, task: 12, reminder: 9, category: largestCategoryId });
  } else {
    const counters = loadCounters();
    if (!Number.isInteger(counters.category) || counters.category < largestCategoryId) {
      counters.category = largestCategoryId;
      writeStorage(STORAGE_KEYS.counters, counters);
    }
  }
  const tasks = loadCollection(STORAGE_KEYS.tasks);
  let migratedTasks = false;
  for (const task of tasks) {
    if (task.status === "COMPLETADO" && !task.closureReason) {
      task.closureReason = "USER_COMPLETED";
      task.completedAt = task.completedAt ?? task.updatedAt ?? localDateTime();
      migratedTasks = true;
    } else if (task.status !== "COMPLETADO" && (task.closureReason || task.completedAt)) {
      task.closureReason = null;
      task.completedAt = null;
      migratedTasks = true;
    }
  }
  if (migratedTasks) {
    saveCollection(STORAGE_KEYS.tasks, tasks);
  }
}

function loadCollection(key) {
  const value = readJson(key);
  if (!Array.isArray(value)) {
    throw new Error(`Los datos guardados (${key}) no tienen un formato válido.`);
  }
  return value;
}

function saveCollection(key, value) {
  writeStorage(key, value);
}

function loadCounters() {
  const counters = readJson(STORAGE_KEYS.counters);
  if (!counters || typeof counters !== "object") {
    throw new Error("El contador de identificadores guardado no es válido.");
  }
  return counters;
}

function nextId(entity) {
  const counters = loadCounters();
  counters[entity] = Number(counters[entity] ?? 0) + 1;
  writeStorage(STORAGE_KEYS.counters, counters);
  return counters[entity];
}

function clone(value) {
  return value === null ? null : JSON.parse(JSON.stringify(value));
}

function errorResponse(status, message, path) {
  const payload = {
    timestamp: new Date().toISOString(),
    status,
    message,
    path
  };
  const error = new Error(message);
  error.status = status;
  error.payload = payload;
  throw error;
}

function isEmail(value, maxLength = Infinity) {
  return typeof value === "string" && value.length <= maxLength && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00`);
  return !Number.isNaN(date.getTime()) && localDateFromDate(date) === value;
}

function isDateTime(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && localDateFromDate(date) === value.slice(0, 10);
}

function visibleCategories(userId) {
  const ownCategories = loadCollection(STORAGE_KEYS.categories)
    .filter((category) => category.userId === userId)
    .sort((a, b) => a.id - b.id)
    .map(({ id, name, color }) => ({ id, name, color, builtIn: false }));
  return [...CATEGORIES, ...ownCategories];
}

function categoryById(id) {
  const own = loadCollection(STORAGE_KEYS.categories).find((category) => category.id === id);
  return own
    ? { id: own.id, name: own.name, color: own.color, builtIn: false }
    : CATEGORIES.find((category) => category.id === id);
}

function taskResponse(task) {
  const category = categoryById(task.categoryId);
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate,
    completedAt: task.completedAt ?? null,
    closureReason: task.closureReason ?? null,
    categoryId: task.categoryId,
    categoryName: category.name,
    categoryColor: category.color,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt
  };
}

function reminderResponse(reminder) {
  const category = categoryById(reminder.categoryId);
  return {
    id: reminder.id,
    title: reminder.title,
    description: reminder.description,
    remindAt: reminder.remindAt,
    active: reminder.active,
    recurrence: reminder.recurrence,
    categoryId: reminder.categoryId,
    categoryName: category.name,
    categoryColor: category.color,
    taskId: reminder.taskId,
    createdAt: reminder.createdAt,
    updatedAt: reminder.updatedAt
  };
}

function currentUser(path) {
  let token;
  try {
    token = localStorage.getItem(SESSION_KEYS.token);
  } catch (error) {
    throw new Error("No se pudo leer la sesión guardada en el navegador.", { cause: error });
  }
  if (!token) {
    return errorResponse(401, "Se requiere autenticación", path);
  }
  const userId = Number(String(token).match(/^mock-token-(\d+)$/)?.[1]);
  const user = loadCollection(STORAGE_KEYS.users).find((candidate) => candidate.id === userId);
  if (!user) {
    return errorResponse(401, "La sesión no es válida", path);
  }
  return user;
}

function positiveInteger(value, field, path) {
  const number = Number(value);
  if (!Number.isInteger(number) || number <= 0) {
    errorResponse(400, `${field} debe ser un entero positivo`, path);
  }
  return number;
}

function validateTitle(body, path) {
  if (typeof body.title !== "string" || !body.title.trim()) {
    errorResponse(400, "El título es obligatorio", path);
  }
  if (body.title.length > 200) {
    errorResponse(400, "El título no puede superar 200 caracteres", path);
  }
}

function validateOptionalText(value, field, path) {
  if (value !== undefined && value !== null && typeof value !== "string") {
    errorResponse(400, `${field} debe ser texto`, path);
  }
  if (typeof value === "string" && value.length > 500) {
    errorResponse(400, `${field} no puede superar 500 caracteres`, path);
  }
}

function validateTaskBody(body, path, user) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    errorResponse(400, "El cuerpo de la solicitud no es válido", path);
  }
  validateTitle(body, path);
  if (!TASK_STATUSES.includes(body.status)) {
    errorResponse(400, "El estado de la tarea no es válido", path);
  }
  if (!TASK_PRIORITIES.includes(body.priority)) {
    errorResponse(400, "La prioridad de la tarea no es válida", path);
  }
  const categoryId = positiveInteger(body.categoryId, "categoryId", path);
  if (!visibleCategories(user.id).some((category) => category.id === categoryId)) {
    errorResponse(400, "La categoría no existe o no está disponible", path);
  }
  validateOptionalText(body.description, "La descripción", path);
  if (body.dueDate !== undefined && body.dueDate !== null && !isDate(body.dueDate)) {
    errorResponse(400, "dueDate debe ser una fecha válida en formato yyyy-MM-dd", path);
  }
  return { ...body, categoryId, description: body.description ?? null, dueDate: body.dueDate ?? null };
}

function validateReminderBody(body, path, user) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    errorResponse(400, "El cuerpo de la solicitud no es válido", path);
  }
  validateTitle(body, path);
  if (!isDateTime(body.remindAt)) {
    errorResponse(400, "remindAt es obligatorio y debe ser una fecha-hora válida", path);
  }
  const categoryId = positiveInteger(body.categoryId, "categoryId", path);
  if (!visibleCategories(user.id).some((category) => category.id === categoryId)) {
    errorResponse(400, "La categoría no existe o no está disponible", path);
  }
  validateOptionalText(body.description, "La descripción", path);
  if (body.recurrence !== undefined && body.recurrence !== null && !RECURRENCES.includes(body.recurrence)) {
    errorResponse(400, "La recurrencia no es válida", path);
  }

  let taskId = body.taskId ?? null;
  if (taskId !== null) {
    taskId = positiveInteger(taskId, "taskId", path);
    if (!loadCollection(STORAGE_KEYS.tasks).some((task) => task.id === taskId && task.userId === user.id)) {
      errorResponse(404, "La tarea relacionada no existe", path);
    }
  }
  return {
    ...body,
    categoryId,
    description: body.description ?? null,
    recurrence: body.recurrence ?? "NINGUNA",
    taskId
  };
}

function filterCollection(query, kind, path, items) {
  const filters = query && typeof query === "object" ? query : {};
  let filtered = items;
  if (filters.categoryId !== undefined && filters.categoryId !== null && filters.categoryId !== "") {
    const categoryId = positiveInteger(filters.categoryId, "categoryId", path);
    filtered = filtered.filter((item) => item.categoryId === categoryId);
  }
  if (kind === "tasks" && filters.status !== undefined && filters.status !== null && filters.status !== "") {
    if (!TASK_STATUSES.includes(filters.status)) {
      errorResponse(400, "El estado de la tarea no es válido", path);
    }
    filtered = filtered.filter((item) => item.status === filters.status);
  }
  if (kind === "reminders" && filters.active !== undefined && filters.active !== null && filters.active !== "") {
    if (filters.active !== true && filters.active !== false && filters.active !== "true" && filters.active !== "false") {
      errorResponse(400, "active debe ser true o false", path);
    }
    filtered = filtered.filter((item) => item.active === (filters.active === true || filters.active === "true"));
  }

  const dateField = kind === "tasks" ? "dueDate" : "remindAt";
  const validDate = kind === "tasks" ? isDate : isDateTime;
  for (const bound of ["from", "to"]) {
    if (filters[bound] !== undefined && filters[bound] !== null && filters[bound] !== "") {
      if (!validDate(filters[bound])) {
        errorResponse(400, `El filtro ${bound} tiene un formato de fecha no válido`, path);
      }
    }
  }
  if (filters.from && filters.to && filters.from > filters.to) {
    errorResponse(400, "La fecha inicial no puede ser posterior a la fecha final", path);
  }
  if (filters.from) {
    filtered = filtered.filter((item) => item[dateField] !== null && item[dateField] >= filters.from);
  }
  if (filters.to) {
    filtered = filtered.filter((item) => item[dateField] !== null && item[dateField] <= filters.to);
  }
  return filtered;
}

function resolveTask(path, user) {
  const match = path.match(/^\/api\/tasks\/([^/]+)$/);
  if (!match) {
    return null;
  }
  const id = positiveInteger(match[1], "id", path);
  const task = loadCollection(STORAGE_KEYS.tasks).find((item) => item.id === id && item.userId === user.id);
  if (!task) {
    errorResponse(404, "La tarea no existe", path);
  }
  return task;
}

function resolveReminder(path, user) {
  const match = path.match(/^\/api\/reminders\/([^/]+)(?:\/(pause|resume))?$/);
  if (!match) {
    return null;
  }
  const id = positiveInteger(match[1], "id", path);
  const reminders = loadCollection(STORAGE_KEYS.reminders);
  const reminder = reminders.find((item) => item.id === id && item.userId === user.id);
  if (!reminder) {
    errorResponse(404, "El recordatorio no existe", path);
  }
  return { reminder, reminders, action: match[2] };
}

function adminStats() {
  const users = loadCollection(STORAGE_KEYS.users);
  const tasks = loadCollection(STORAGE_KEYS.tasks);
  const reminders = loadCollection(STORAGE_KEYS.reminders);
  const categories = [
    ...CATEGORIES,
    ...loadCollection(STORAGE_KEYS.categories).map(({ id, name, color }) => ({ id, name, color, builtIn: false }))
  ];
  return {
    tasksByStatus: TASK_STATUSES.map((status) => ({
      status,
      taskCount: tasks.filter((task) => task.status === status).length
    })),
    activeRemindersByCategory: categories.map((category) => ({
      categoryId: category.id,
      categoryName: category.name,
      color: category.color,
      activeReminderCount: reminders.filter((reminder) => reminder.categoryId === category.id && reminder.active).length
    })).filter((category) => category.activeReminderCount > 0),
    tasksByPriority: TASK_PRIORITIES.map((priority) => ({
      priority,
      taskCount: tasks.filter((task) => task.priority === priority).length
    })),
    activityByUser: users.map((user) => ({
      userId: user.id,
      fullName: user.fullName,
      email: user.email,
      taskCount: tasks.filter((task) => task.userId === user.id).length,
      reminderCount: reminders.filter((reminder) => reminder.userId === user.id).length
    })),
    overdueTasks: tasks.filter((task) => task.status !== "COMPLETADO" && task.dueDate && task.dueDate < localDate()).length
  };
}

function closeExpiredTasks() {
  const tasks = loadCollection(STORAGE_KEYS.tasks);
  const today = localDate();
  const closedAt = localDateTime();
  let changed = false;
  for (const task of tasks) {
    if (task.status !== "COMPLETADO" && task.dueDate && task.dueDate < today) {
      closeTaskForExpiration(task, closedAt);
      changed = true;
    }
  }
  if (changed) {
    saveCollection(STORAGE_KEYS.tasks, tasks);
  }
}

function closeTaskForExpiration(task, closedAt = localDateTime()) {
  if (task.status === "COMPLETADO") {
    return;
  }
  task.status = "COMPLETADO";
  task.completedAt = closedAt;
  task.closureReason = "TIME_EXPIRED";
  task.updatedAt = closedAt;
}

async function request(method, rawPath, body, query) {
  await new Promise((resolve) => window.setTimeout(resolve, 200 + Math.floor(Math.random() * 201)));
  ensureSeeded();
  closeExpiredTasks();
  const path = rawPath.split("?")[0].replace(/\/+$/, "") || "/";

  if (method === "POST" && path === "/api/auth/login") {
    if (!body || !isEmail(body.email) || typeof body.password !== "string" || !body.password) {
      errorResponse(400, "El correo y la contraseña son obligatorios; el correo debe ser válido", path);
    }
    const user = loadCollection(STORAGE_KEYS.users).find((item) => item.email.toLowerCase() === body.email.toLowerCase() && item.password === body.password);
    if (!user) {
      errorResponse(401, "Correo electrónico o contraseña incorrectos", path);
    }
    return {
      token: `mock-token-${user.id}`,
      fullName: user.fullName,
      email: user.email,
      role: user.role
    };
  }

  if (method === "POST" && path === "/api/auth/register") {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      errorResponse(400, "El cuerpo de la solicitud no es válido", path);
    }
    if (typeof body.fullName !== "string" || !body.fullName.trim()) {
      errorResponse(400, "El nombre completo es obligatorio", path);
    }
    if (body.fullName.length > 120) {
      errorResponse(400, "El nombre completo no puede superar 120 caracteres", path);
    }
    if (!isEmail(body.email, 190)) {
      errorResponse(400, "El correo electrónico debe ser válido y no superar 190 caracteres", path);
    }
    if (typeof body.password !== "string" || body.password.length < 8 || body.password.length > 72) {
      errorResponse(400, "La contraseña debe tener entre 8 y 72 caracteres", path);
    }
    const users = loadCollection(STORAGE_KEYS.users);
    if (users.some((user) => user.email.toLowerCase() === body.email.toLowerCase())) {
      errorResponse(400, "El correo electrónico ya está registrado", path);
    }
    const user = {
      id: nextId("user"),
      fullName: body.fullName,
      email: body.email,
      password: body.password,
      role: "USER"
    };
    users.push(user);
    saveCollection(STORAGE_KEYS.users, users);
    return { fullName: user.fullName, email: user.email, role: "USER" };
  }

  const user = currentUser(path);
  if (method === "GET" && path === "/api/categories") {
    return visibleCategories(user.id);
  }
  if (method === "POST" && path === "/api/categories") {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      errorResponse(400, "El cuerpo de la solicitud no es válido", path);
    }
    if (typeof body.name !== "string" || !body.name.trim() || body.name.length > 50 || body.name !== body.name.trim()) {
      errorResponse(400, "El nombre debe tener entre 1 y 50 caracteres y no incluir espacios al inicio o al final", path);
    }
    if (typeof body.color !== "string" || !/^#[0-9A-Fa-f]{6}$/.test(body.color)) {
      errorResponse(400, "El color debe tener formato hexadecimal #RRGGBB", path);
    }
    const categories = visibleCategories(user.id);
    if (categories.some((category) => category.name.toLocaleLowerCase("es") === body.name.toLocaleLowerCase("es"))) {
      errorResponse(400, "Ya existe una categoría con ese nombre", path);
    }
    const owned = loadCollection(STORAGE_KEYS.categories);
    if (owned.filter((category) => category.userId === user.id).length >= 15) {
      errorResponse(400, "No puedes crear más de 15 categorías propias", path);
    }
    const category = {
      id: nextId("category"),
      name: body.name,
      color: body.color.toUpperCase(),
      builtIn: false,
      userId: user.id
    };
    owned.push(category);
    saveCollection(STORAGE_KEYS.categories, owned);
    return { id: category.id, name: category.name, color: category.color, builtIn: false };
  }
  if (method === "DELETE" && path.startsWith("/api/categories/")) {
    const categoryMatch = path.match(/^\/api\/categories\/([^/]+)$/);
    if (!categoryMatch) {
      errorResponse(404, "La ruta solicitada no existe", path);
    }
    const id = positiveInteger(categoryMatch[1], "id", path);
    if (CATEGORIES.some((category) => category.id === id)) {
      errorResponse(409, "No se puede eliminar una categoría base", path);
    }
    const categories = loadCollection(STORAGE_KEYS.categories);
    const category = categories.find((item) => item.id === id && item.userId === user.id);
    if (!category) {
      errorResponse(404, "La categoría no existe", path);
    }
    const hasItems = loadCollection(STORAGE_KEYS.tasks).some((task) => task.userId === user.id && task.categoryId === id)
      || loadCollection(STORAGE_KEYS.reminders).some((reminder) => reminder.userId === user.id && reminder.categoryId === id);
    if (hasItems) {
      errorResponse(409, "No se puede eliminar: la categoría tiene tareas o recordatorios", path);
    }
    saveCollection(STORAGE_KEYS.categories, categories.filter((item) => item.id !== id));
    return null;
  }
  if (method === "GET" && path === "/api/admin/stats") {
    if (user.role !== "ADMIN") {
      errorResponse(403, "No tienes permisos para acceder a este recurso", path);
    }
    return adminStats();
  }

  if (path === "/api/tasks" && method === "GET") {
    const tasks = loadCollection(STORAGE_KEYS.tasks).filter((task) => task.userId === user.id);
    return filterCollection(query, "tasks", path, tasks).map(taskResponse);
  }
  if (path === "/api/tasks" && method === "POST") {
    const values = validateTaskBody(body, path, user);
    const now = localDateTime();
    const task = {
      id: nextId("task"),
      ...values,
      completedAt: values.status === "COMPLETADO" ? now : null,
      closureReason: values.status === "COMPLETADO" ? "USER_COMPLETED" : null,
      userId: user.id,
      createdAt: now,
      updatedAt: now
    };
    if (task.status !== "COMPLETADO" && task.dueDate && task.dueDate < localDate()) {
      closeTaskForExpiration(task, now);
    }
    const tasks = loadCollection(STORAGE_KEYS.tasks);
    tasks.push(task);
    saveCollection(STORAGE_KEYS.tasks, tasks);
    return taskResponse(task);
  }
  if (path === "/api/tasks" && method === "PUT") {
    errorResponse(404, "La tarea no existe", path);
  }
  if (path.startsWith("/api/tasks/")) {
    const statusMatch = path.match(/^\/api\/tasks\/([^/]+)\/status$/);
    const taskMatch = path.match(/^\/api\/tasks\/([^/]+)$/);
    if (method === "PATCH" && statusMatch) {
      const task = resolveTask(`/api/tasks/${statusMatch[1]}`, user);
      if (!body || !TASK_STATUSES.includes(body.status)) {
        errorResponse(400, "El estado de la tarea no es válido", path);
      }
      const transitionedToComplete = task.status !== "COMPLETADO" && body.status === "COMPLETADO";
      task.status = body.status;
      const now = localDateTime();
      if (transitionedToComplete) {
        task.completedAt = now;
        task.closureReason = "USER_COMPLETED";
      } else if (body.status !== "COMPLETADO") {
        task.completedAt = null;
        task.closureReason = null;
      }
      task.updatedAt = now;
      const tasks = loadCollection(STORAGE_KEYS.tasks);
      saveCollection(STORAGE_KEYS.tasks, tasks.map((item) => item.id === task.id ? task : item));
      return taskResponse(task);
    }
    if (!taskMatch) {
      errorResponse(404, "La ruta solicitada no existe", path);
    }
    if (method === "GET") {
      return taskResponse(resolveTask(path, user));
    }
    if (method === "PUT") {
      const task = resolveTask(path, user);
      const values = validateTaskBody(body, path, user);
      const now = localDateTime();
      const transitionedToComplete = values.status === "COMPLETADO" && task.status !== "COMPLETADO";
      const updated = {
        ...task,
        ...values,
        id: task.id,
        userId: user.id,
        completedAt: values.status === "COMPLETADO" ? (transitionedToComplete ? now : task.completedAt ?? now) : null,
        closureReason: values.status === "COMPLETADO"
          ? (transitionedToComplete ? "USER_COMPLETED" : task.closureReason ?? "USER_COMPLETED")
          : null,
        updatedAt: now
      };
      if (updated.status !== "COMPLETADO" && updated.dueDate && updated.dueDate < localDate()) {
        closeTaskForExpiration(updated, now);
      }
      const tasks = loadCollection(STORAGE_KEYS.tasks);
      saveCollection(STORAGE_KEYS.tasks, tasks.map((item) => item.id === task.id ? updated : item));
      return taskResponse(updated);
    }
    if (method === "DELETE") {
      const task = resolveTask(path, user);
      const tasks = loadCollection(STORAGE_KEYS.tasks);
      saveCollection(STORAGE_KEYS.tasks, tasks.filter((item) => item.id !== task.id));
      return null;
    }
    errorResponse(404, "La ruta solicitada no existe", path);
  }

  if (path === "/api/reminders" && method === "GET") {
    const reminders = loadCollection(STORAGE_KEYS.reminders).filter((reminder) => reminder.userId === user.id);
    return filterCollection(query, "reminders", path, reminders).map(reminderResponse);
  }
  if (path === "/api/reminders" && method === "POST") {
    const values = validateReminderBody(body, path, user);
    const now = localDateTime();
    const reminder = {
      id: nextId("reminder"),
      ...values,
      active: true,
      userId: user.id,
      createdAt: now,
      updatedAt: now
    };
    const reminders = loadCollection(STORAGE_KEYS.reminders);
    reminders.push(reminder);
    saveCollection(STORAGE_KEYS.reminders, reminders);
    return reminderResponse(reminder);
  }
  if (path.startsWith("/api/reminders/")) {
    if (!/^\/api\/reminders\/[^/]+(?:\/(?:pause|resume))?$/.test(path)) {
      errorResponse(404, "La ruta solicitada no existe", path);
    }
    if (method === "GET" || method === "PUT" || method === "PATCH" || method === "DELETE") {
      const resolved = resolveReminder(path, user);
      if (method === "GET") {
        if (resolved.action) {
          errorResponse(404, "La ruta solicitada no existe", path);
        }
        return reminderResponse(resolved.reminder);
      }
      if (method === "PUT") {
        if (resolved.action) {
          errorResponse(404, "La ruta solicitada no existe", path);
        }
        const values = validateReminderBody(body, path, user);
        const updated = { ...resolved.reminder, ...values, id: resolved.reminder.id, userId: user.id, active: resolved.reminder.active, updatedAt: localDateTime() };
        saveCollection(STORAGE_KEYS.reminders, resolved.reminders.map((item) => item.id === updated.id ? updated : item));
        return reminderResponse(updated);
      }
      if (method === "PATCH") {
        if (resolved.action !== "pause" && resolved.action !== "resume") {
          errorResponse(404, "La ruta solicitada no existe", path);
        }
        resolved.reminder.active = resolved.action === "resume";
        resolved.reminder.updatedAt = localDateTime();
        saveCollection(STORAGE_KEYS.reminders, resolved.reminders.map((item) => item.id === resolved.reminder.id ? resolved.reminder : item));
        return reminderResponse(resolved.reminder);
      }
      if (resolved.action) {
        errorResponse(404, "La ruta solicitada no existe", path);
      }
      saveCollection(STORAGE_KEYS.reminders, resolved.reminders.filter((item) => item.id !== resolved.reminder.id));
      return null;
    }
  }

  errorResponse(404, "La ruta solicitada no existe", path);
}

export function get(path, query) {
  return request("GET", path, undefined, query).then(clone);
}

export function post(path, body) {
  return request("POST", path, body).then(clone);
}

export function put(path, body) {
  return request("PUT", path, body).then(clone);
}

export function patch(path, body) {
  return request("PATCH", path, body).then(clone);
}

export function del(path) {
  return request("DELETE", path).then(clone);
}

export function resetMockData() {
  try {
    for (let index = localStorage.length - 1; index >= 0; index -= 1) {
      const key = localStorage.key(index);
      if (key && key.startsWith("pilaspues_")) {
        localStorage.removeItem(key);
      }
    }
  } catch (error) {
    throw new Error("No se pudieron borrar los datos del navegador.", { cause: error });
  }
  ensureSeeded();
}

# Contrato de la API

Contrato basado en los controladores, DTOs, servicios y configuración de seguridad del backend.

- **URL base local:** `http://localhost:8080`
- **Autenticación:** JWT stateless. En las rutas protegidas enviar `Authorization: Bearer <token>` y `Accept: application/json`. En solicitudes con cuerpo JSON, enviar también `Content-Type: application/json`.
- **Roles:** `USER` y `ADMIN`. El registro público siempre crea un usuario `USER`; el cliente no envía ni elige el rol.
- Los IDs son números enteros (`Long`). Los campos de texto son cadenas. Los campos marcados como opcionales pueden omitirse o enviarse como `null`, según se indica.
- Todas las tareas y recordatorios devueltos o modificados en sus endpoints pertenecen al usuario autenticado. Si el recurso no existe o pertenece a otro usuario, el backend responde `404`.

## Fechas y enumeraciones

- `dueDate`: fecha ISO `yyyy-MM-dd`, por ejemplo `"2026-12-19"`. Corresponde a una fecha sin hora ni zona horaria.
- `remindAt`, `createdAt` y `updatedAt`: fecha-hora ISO local, por ejemplo `"2026-12-19T14:30:00"`. No lleva zona horaria ni sufijo `Z`.
- Los filtros `from` y `to` de tareas reciben fechas ISO `yyyy-MM-dd`; los de recordatorios reciben fecha-hora ISO local `yyyy-MM-dd'T'HH:mm:ss`.
- `status` (tareas): `PENDIENTE`, `EN_PROGRESO`, `COMPLETADO`.
- `priority` (tareas): `BAJA`, `MEDIA`, `ALTA`.
- `recurrence` (recordatorios): `NINGUNA`, `DIARIA`, `SEMANAL`, `MENSUAL`. Si se omite o es `null` al crear o actualizar un recordatorio, se guarda `NINGUNA`.
- `active` es booleano. Los endpoints para pausar y reanudar actualizan este valor.

## Auth

### Registrar usuario

`POST /api/auth/register` — No requiere token ni rol.

Body:

```json
{
  "fullName": "María Pérez",
  "email": "maria@example.com",
  "password": "ClaveSegura123"
}
```

`fullName`: obligatorio, máximo 120 caracteres. `email`: obligatorio, formato de correo válido, máximo 190 caracteres. `password`: obligatorio, entre 8 y 72 caracteres.

Respuesta `201 Created`:

```json
{
  "fullName": "María Pérez",
  "email": "maria@example.com",
  "role": "USER"
}
```

El correo duplicado produce `400 Bad Request`. Esta operación no devuelve token ni inicia sesión automáticamente.

### Iniciar sesión

`POST /api/auth/login` — No requiere token ni rol.

Body:

```json
{
  "email": "usuario@demo.com",
  "password": "Usuario123*"
}
```

`email` y `password` son obligatorios; el correo debe tener formato válido.

Respuesta `200 OK`:

```json
{
  "token": "<jwt>",
  "fullName": "Usuario Demo",
  "email": "usuario@demo.com",
  "role": "USER"
}
```

Credenciales inválidas producen `401 Unauthorized`.

## Tasks

Todos los endpoints requieren token; disponibles para `USER` y `ADMIN`.

### Listar tareas

`GET /api/tasks`

Parámetros de consulta opcionales:

| Parámetro | Tipo | Descripción |
|---|---|---|
| `categoryId` | entero positivo | Filtra por categoría. |
| `status` | enum | Uno de los valores válidos de estado. |
| `from` | fecha `yyyy-MM-dd` | Límite inferior del rango de `dueDate`. |
| `to` | fecha `yyyy-MM-dd` | Límite superior del rango de `dueDate`. |

Si se envían ambos límites, `from` no puede ser posterior a `to`.

Respuesta `200 OK` (lista; puede estar vacía):

```json
[
  {
    "id": 1,
    "title": "Preparar informe semanal",
    "description": "Consolidar avances y pendientes.",
    "status": "PENDIENTE",
    "priority": "ALTA",
    "dueDate": "2026-12-19",
    "categoryId": 1,
    "categoryName": "Trabajo",
    "categoryColor": "#4F46E5",
    "createdAt": "2026-12-17T10:00:00",
    "updatedAt": "2026-12-17T10:00:00"
  }
]
```

### Obtener tarea

`GET /api/tasks/{id}` — `id`: entero positivo.

Respuesta `200 OK` (ejemplo: el mismo JSON de tarea mostrado en `GET /api/tasks`). Si no se encuentra entre las tareas del usuario, responde `404 Not Found`.

### Crear tarea

`POST /api/tasks`

Body:

```json
{
  "title": "Preparar informe semanal",
  "description": "Consolidar avances y pendientes.",
  "status": "PENDIENTE",
  "priority": "ALTA",
  "dueDate": "2026-12-19",
  "categoryId": 1
}
```

`title` es obligatorio y admite hasta 200 caracteres; `status`, `priority` y `categoryId` son obligatorios; `categoryId` debe ser positivo. `description` y `dueDate` son opcionales y aceptan `null`.

Respuesta `201 Created` (ejemplo: el mismo JSON de tarea mostrado en `GET /api/tasks`).

### Reemplazar tarea

`PUT /api/tasks/{id}` — `id`: entero positivo. El body tiene la misma forma y validaciones que `POST /api/tasks`; enviar todos los campos requeridos.

Respuesta `200 OK` (ejemplo: el mismo JSON de tarea mostrado en `GET /api/tasks`, con los campos actualizados).

### Actualizar estado de tarea

`PATCH /api/tasks/{id}/status` — `id`: entero positivo.

Body:

```json
{
  "status": "EN_PROGRESO"
}
```

`status` es obligatorio y debe ser un valor válido del enum.

Respuesta `200 OK` (ejemplo: el mismo JSON de tarea mostrado en `GET /api/tasks`, con el estado actualizado).

### Eliminar tarea

`DELETE /api/tasks/{id}` — `id`: entero positivo.

Respuesta `204 No Content`; no devuelve body.

## Reminders

Todos los endpoints requieren token; disponibles para `USER` y `ADMIN`.

### Listar recordatorios

`GET /api/reminders`

Parámetros de consulta opcionales:

| Parámetro | Tipo | Descripción |
|---|---|---|
| `categoryId` | entero positivo | Filtra por categoría. |
| `active` | booleano | Filtra por estado activo. |
| `from` | fecha-hora ISO local | Límite inferior del rango de `remindAt`. |
| `to` | fecha-hora ISO local | Límite superior del rango de `remindAt`. |

Si se envían ambos límites, `from` no puede ser posterior a `to`.

Respuesta `200 OK` (lista; puede estar vacía):

```json
[
  {
    "id": 1,
    "title": "Enviar informe semanal",
    "description": "Compartir el informe con el equipo.",
    "remindAt": "2026-12-18T10:30:00",
    "active": true,
    "recurrence": "NINGUNA",
    "categoryId": 1,
    "categoryName": "Trabajo",
    "categoryColor": "#4F46E5",
    "taskId": 1,
    "createdAt": "2026-12-17T10:00:00",
    "updatedAt": "2026-12-17T10:00:00"
  }
]
```

### Obtener recordatorio

`GET /api/reminders/{id}` — `id`: entero positivo.

Respuesta `200 OK` (ejemplo: el mismo JSON de recordatorio mostrado en `GET /api/reminders`). Si no se encuentra entre los recordatorios del usuario, responde `404 Not Found`.

### Crear recordatorio

`POST /api/reminders`

Body:

```json
{
  "title": "Enviar informe semanal",
  "description": "Compartir el informe con el equipo.",
  "remindAt": "2026-12-18T10:30:00",
  "recurrence": "NINGUNA",
  "categoryId": 1,
  "taskId": 1
}
```

`title` es obligatorio y admite hasta 200 caracteres; `remindAt` y `categoryId` son obligatorios; `categoryId` y, si se envía, `taskId` deben ser positivos. `description`, `recurrence` y `taskId` son opcionales y aceptan `null`. `taskId`, si se proporciona, debe identificar una tarea propia del usuario.

Respuesta `201 Created` (ejemplo: el mismo JSON de recordatorio mostrado en `GET /api/reminders`, con `active: true`).

### Reemplazar recordatorio

`PUT /api/reminders/{id}` — `id`: entero positivo. El body tiene la misma forma y validaciones que `POST /api/reminders`; enviar todos los campos requeridos.

Respuesta `200 OK` (ejemplo: el mismo JSON de recordatorio mostrado en `GET /api/reminders`, con los campos actualizados).

### Pausar recordatorio

`PATCH /api/reminders/{id}/pause` — `id`: entero positivo. No requiere body.

Respuesta `200 OK` (ejemplo: el mismo JSON de recordatorio mostrado en `GET /api/reminders`, con `active: false`).

### Reanudar recordatorio

`PATCH /api/reminders/{id}/resume` — `id`: entero positivo. No requiere body.

Respuesta `200 OK` (ejemplo: el mismo JSON de recordatorio mostrado en `GET /api/reminders`, con `active: true`).

### Eliminar recordatorio

`DELETE /api/reminders/{id}` — `id`: entero positivo.

Respuesta `204 No Content`; no devuelve body.

## Categories

### Listar categorías

`GET /api/categories` — Requiere token; disponible para `USER` y `ADMIN`. No acepta parámetros de consulta.

Respuesta `200 OK` (lista ordenada por ID):

```json
[
  {
    "id": 1,
    "name": "Trabajo",
    "color": "#4F46E5"
  },
  {
    "id": 2,
    "name": "Vida General",
    "color": "#16A34A"
  },
  {
    "id": 3,
    "name": "Personal / Estudio",
    "color": "#EA580C"
  }
]
```

## Admin / stats

### Obtener estadísticas

`GET /api/admin/stats` — Requiere token con rol `ADMIN`. No acepta parámetros de consulta.

Respuesta `200 OK`:

```json
{
  "tasksByStatus": [
    {
      "status": "PENDIENTE",
      "taskCount": 8
    },
    {
      "status": "EN_PROGRESO",
      "taskCount": 2
    },
    {
      "status": "COMPLETADO",
      "taskCount": 2
    }
  ],
  "activeRemindersByCategory": [
    {
      "categoryId": 1,
      "categoryName": "Trabajo",
      "color": "#4F46E5",
      "activeReminderCount": 3
    }
  ],
  "tasksByPriority": [
    {
      "priority": "ALTA",
      "taskCount": 4
    },
    {
      "priority": "MEDIA",
      "taskCount": 4
    },
    {
      "priority": "BAJA",
      "taskCount": 4
    }
  ],
  "activityByUser": [
    {
      "userId": 1,
      "fullName": "Usuario Demo",
      "email": "usuario@demo.com",
      "taskCount": 12,
      "reminderCount": 9
    }
  ],
  "overdueTasks": 0
}
```

`tasksByStatus` contiene `status` y `taskCount`; `activeRemindersByCategory`, `categoryId`, `categoryName`, `color` y `activeReminderCount`; `tasksByPriority`, `priority` y `taskCount`; `activityByUser`, `userId`, `fullName`, `email`, `taskCount` y `reminderCount`. `overdueTasks` es el total de tareas vencidas no completadas.

Un token ausente o inválido produce `401 Unauthorized`; un token de `USER` produce `403 Forbidden`.

## Errores HTTP

El backend devuelve errores como JSON con esta forma:

```json
{
  "timestamp": "2026-12-17T15:00:00Z",
  "status": 400,
  "message": "El título es obligatorio",
  "path": "/api/tasks"
}
```

- `timestamp`: instante ISO-8601 UTC.
- `status`: código HTTP numérico.
- `message`: mensaje legible. En errores de validación puede ser el primer mensaje de campo; el backend no garantiza una lista completa de errores.
- `path`: ruta solicitada, sin parámetros de consulta.

Códigos posibles definidos por los controladores y manejadores de excepción:

| Código | Uso |
|---|---|
| `200 OK` | Lecturas, actualizaciones y acciones de pausa/reanudación exitosas. |
| `201 Created` | Registro y creación de tareas o recordatorios. |
| `204 No Content` | Eliminación exitosa, sin body. |
| `400 Bad Request` | Validación, JSON o enums/formato inválidos, filtros inválidos, rango de fechas invertido, categoría inexistente o correo duplicado. |
| `401 Unauthorized` | Login con credenciales inválidas o solicitud a ruta protegida sin autenticación válida. |
| `403 Forbidden` | Usuario sin rol autorizado, por ejemplo `USER` en `/api/admin/**`. |
| `404 Not Found` | Tarea o recordatorio inexistente o no perteneciente al usuario; tarea relacionada no encontrada. |
| `500 Internal Server Error` | Error inesperado del servidor. |

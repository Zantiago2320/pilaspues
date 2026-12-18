# Contrato de la API

Contrato basado en los controladores, DTOs, servicios y configuración de seguridad del backend, con los cambios de la versión 1.1 (categorías propias, descripción corta, `completedAt` e histórico).

- **URL base local:** `http://localhost:8080`
- **Autenticación:** JWT stateless. En las rutas protegidas enviar `Authorization: Bearer <token>` y `Accept: application/json`. En solicitudes con cuerpo JSON, enviar también `Content-Type: application/json`.
- **Roles:** `USER` y `ADMIN`. El registro público siempre crea un usuario `USER`; el cliente no envía ni elige el rol.
- Los IDs son números enteros (`Long`). Los campos de texto son cadenas. Los campos marcados como opcionales pueden omitirse o enviarse como `null`, según se indica.
- Todas las tareas, recordatorios y categorías personalizadas devueltos o modificados pertenecen al usuario autenticado. Si el recurso no existe o pertenece a otro usuario, el backend responde `404`.

## Cambios de la versión 1.1

- **Categorías propias:** `POST /api/categories` y `DELETE /api/categories/{id}`. Las 3 categorías base siguen existiendo para todos y no se pueden eliminar.
- `GET /api/categories` devuelve ahora el campo `builtIn` y solo las categorías visibles para el usuario (las base y las propias).
- **Descripción corta:** `description` de tareas y recordatorios admite hasta 500 caracteres.
- **Tareas:** nuevo campo de respuesta `completedAt`, que alimenta el histórico.
- **Cierre de tareas:** `closureReason` distingue `USER_COMPLETED` y `TIME_EXPIRED`. Las tareas abiertas se cierran automáticamente al pasar su fecha límite.
- Nuevo código HTTP `409 Conflict` para eliminar categorías que no se pueden borrar.

## Fechas y enumeraciones

- `dueDate`: fecha ISO `yyyy-MM-dd`, por ejemplo `"2026-12-19"`. Corresponde a una fecha sin hora ni zona horaria.
- `remindAt`, `completedAt`, `createdAt` y `updatedAt`: fecha-hora ISO local, por ejemplo `"2026-12-19T14:30:00"`. No lleva zona horaria ni sufijo `Z`.
- Los filtros `from` y `to` de tareas reciben fechas ISO `yyyy-MM-dd`; los de recordatorios reciben fecha-hora ISO local `yyyy-MM-dd'T'HH:mm:ss`.
- `status` (tareas): `PENDIENTE`, `EN_PROGRESO`, `COMPLETADO`.
- `priority` (tareas): `BAJA`, `MEDIA`, `ALTA`.
- `recurrence` (recordatorios): `NINGUNA`, `DIARIA`, `SEMANAL`, `MENSUAL`. Si se omite o es `null` al crear o actualizar un recordatorio, se guarda `NINGUNA`.
- `active` es booleano. Los endpoints para pausar y reanudar actualizan este valor. El backend nunca cambia `active` por su cuenta, ni siquiera cuando la fecha del recordatorio ya pasó.
- `closureReason` (tareas): `USER_COMPLETED` cuando el usuario las finaliza y `TIME_EXPIRED` cuando vence el plazo.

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

## Categories

Existen dos tipos de categorías:

- **Base (`builtIn: true`):** Trabajo, Vida General y Personal / Estudio. Son compartidas, las ven todos los usuarios y no se pueden eliminar.
- **Propias (`builtIn: false`):** las crea cada usuario. Solo las ve y las usa quien las creó.

Al crear o editar tareas y recordatorios, `categoryId` debe corresponder a una categoría visible para el usuario (base o propia). Si no, responde `400 Bad Request`.

### Listar categorías

`GET /api/categories` — Requiere token; disponible para `USER` y `ADMIN`. No acepta parámetros de consulta.

Devuelve las categorías base y las propias del usuario, primero las base y luego las propias, cada grupo ordenado por ID.

Respuesta `200 OK`:

```json
[
  {
    "id": 1,
    "name": "Trabajo",
    "color": "#4F46E5",
    "builtIn": true
  },
  {
    "id": 2,
    "name": "Vida General",
    "color": "#16A34A",
    "builtIn": true
  },
  {
    "id": 3,
    "name": "Personal / Estudio",
    "color": "#EA580C",
    "builtIn": true
  },
  {
    "id": 4,
    "name": "Gimnasio",
    "color": "#DB2777",
    "builtIn": false
  }
]
```

### Crear categoría

`POST /api/categories` — Requiere token; disponible para `USER` y `ADMIN`.

Body:

```json
{
  "name": "Gimnasio",
  "color": "#DB2777"
}
```

`name`: obligatorio, entre 1 y 50 caracteres, sin espacios al inicio ni al final. No puede repetirse (sin distinguir mayúsculas) entre las categorías visibles para el usuario. `color`: obligatorio, formato hexadecimal `#RRGGBB`. Cada usuario puede tener hasta 15 categorías propias.

Respuesta `201 Created`:

```json
{
  "id": 4,
  "name": "Gimnasio",
  "color": "#DB2777",
  "builtIn": false
}
```

Errores `400 Bad Request`: nombre vacío o demasiado largo, color inválido, nombre duplicado o límite de categorías alcanzado.

### Eliminar categoría

`DELETE /api/categories/{id}` — `id`: entero positivo. Requiere token; disponible para `USER` y `ADMIN`.

Respuesta `204 No Content`; no devuelve body.

Errores:

- `404 Not Found`: la categoría no existe o es propia de otro usuario.
- `409 Conflict`: la categoría es base (`builtIn: true`) o todavía tiene tareas o recordatorios asociados. El mensaje indica el motivo, por ejemplo `"No se puede eliminar: la categoría tiene tareas o recordatorios"`. El cliente debe mover o eliminar esos elementos antes de reintentar.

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
    "completedAt": null,
    "closureReason": null,
    "categoryId": 1,
    "categoryName": "Trabajo",
    "categoryColor": "#4F46E5",
    "createdAt": "2026-12-17T10:00:00",
    "updatedAt": "2026-12-17T10:00:00"
  }
]
```

`completedAt` y `closureReason` son `null` mientras la tarea esté abierta. Al pasar manualmente a `COMPLETADO`, se asignan la fecha-hora actual y `USER_COMPLETED`. Si continúa completada en un `PUT`, ambos valores se conservan; al volver a un estado abierto, se limpian.

Una tarea abierta con `dueDate` anterior a la fecha local actual se cierra automáticamente: pasa a `COMPLETADO`, recibe `completedAt` y `closureReason: "TIME_EXPIRED"`. El backend realiza esta transición diariamente a medianoche y también antes de listar u obtener tareas, de modo que tareas vencidas durante una caída se cierran al recuperar el servicio. Una tarea con fecha límite de hoy todavía puede completarse durante ese día.

`closureReason` es de solo respuesta; el cliente no lo envía en `POST`, `PUT` ni `PATCH`. Si se modifica otra propiedad de una tarea ya cerrada por tiempo sin reabrirla, se preserva el motivo original.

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

`title` es obligatorio y admite hasta 200 caracteres; `status`, `priority` y `categoryId` son obligatorios; `categoryId` debe ser positivo y corresponder a una categoría visible para el usuario. `description` es opcional, admite hasta 500 caracteres y acepta `null`; `dueDate` es opcional y acepta `null`.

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

Respuesta `200 OK` (ejemplo: el mismo JSON de tarea mostrado en `GET /api/tasks`, con el estado actualizado y `completedAt` según la regla anterior).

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

`title` es obligatorio y admite hasta 200 caracteres; `remindAt` y `categoryId` son obligatorios; `categoryId` y, si se envía, `taskId` deben ser positivos. `categoryId` debe corresponder a una categoría visible para el usuario. `description` (hasta 500 caracteres), `recurrence` y `taskId` son opcionales y aceptan `null`. `taskId`, si se proporciona, debe identificar una tarea propia del usuario.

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

## Histórico

El historial de cierres se arma en el cliente con `GET /api/tasks`, filtrando `status = COMPLETADO`, mes de `completedAt` y `categoryId`. No hay endpoint separado para el historial.

- **Cerradas por el usuario:** `closureReason = USER_COMPLETED`.
- **Cerradas automáticamente:** `closureReason = TIME_EXPIRED`.
- Las tareas se ordenan por `completedAt` (más reciente primero).
- **Recordatorios pasados:** `remindAt` anterior al momento actual y `recurrence = NINGUNA`; permanecen guardados y su estado activo no cambia.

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

`tasksByStatus` contiene `status` y `taskCount`; `activeRemindersByCategory`, `categoryId`, `categoryName`, `color` y `activeReminderCount`; `tasksByPriority`, `priority` y `taskCount`; `activityByUser`, `userId`, `fullName`, `email`, `taskCount` y `reminderCount`. `overdueTasks` es el total de tareas vencidas no completadas. Las categorías propias de distintos usuarios aparecen como filas separadas en `activeRemindersByCategory`, aunque compartan nombre.

Una tarea que ya fue cerrada automáticamente por vencimiento no cuenta en `overdueTasks`; se consulta en el historial por `closureReason: "TIME_EXPIRED"`.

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
| `201 Created` | Registro y creación de tareas, recordatorios o categorías. |
| `204 No Content` | Eliminación exitosa, sin body. |
| `400 Bad Request` | Validación, JSON o enums/formato inválidos, filtros inválidos, rango de fechas invertido, categoría inexistente o no visible, correo duplicado, nombre de categoría duplicado o límite de categorías alcanzado. |
| `401 Unauthorized` | Login con credenciales inválidas o solicitud a ruta protegida sin autenticación válida. |
| `403 Forbidden` | Usuario sin rol autorizado, por ejemplo `USER` en `/api/admin/**`. |
| `404 Not Found` | Tarea, recordatorio o categoría inexistente o no perteneciente al usuario; tarea relacionada no encontrada. |
| `409 Conflict` | Eliminar una categoría base o una categoría con tareas o recordatorios asociados. |
| `500 Internal Server Error` | Error inesperado del servidor. |
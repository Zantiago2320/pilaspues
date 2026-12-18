# Requisitos funcionales y técnicos

## Alcance

Pilaspues organiza tareas y recordatorios. Esta entrega se ejecuta localmente como frontend estático con mock persistido en el navegador o como frontend conectado a una API Spring Boot y MySQL local. El despliegue en nube queda para una fase posterior.

## Arquitectura

- HTML, CSS y JavaScript son archivos separados; los HTML no contienen `style`, bloques `<style>` ni manejadores `on*` inline.
- Las páginas consultan y modifican datos únicamente a través de `js/api.js`.
- `USE_MOCK` en `js/config.js` activa una sola implementación: `true` usa `js/mock-api.js` y `localStorage`; `false` usa la API REST.
- La persistencia del mock utiliza claves `pilaspues_*`, aislando el estado entre usuarios y sobreviviendo la navegación y recarga.
- El backend es REST con Spring Boot, Spring Security/JWT, validación Jakarta y MySQL.

## Usuarios y privacidad

- El registro público siempre crea un usuario `USER`; el servidor no acepta que el cliente asigne `ADMIN`.
- Solo una sesión autenticada puede acceder a recursos protegidos. Estadísticas de `/api/admin/stats` requieren rol `ADMIN`.
- Cada usuario consulta y modifica solo sus tareas, recordatorios y categorías propias. Un recurso inexistente o perteneciente a otra persona responde `404`, sin revelar su existencia.
- Las tres categorías base son compartidas. Las categorías propias son privadas y tienen límite de 15 por usuario.
- El texto introducido por usuarios se inserta en el DOM de forma segura, usando `textContent` o controles de formulario, no HTML ejecutable.
- No se guardan secretos de conexión ni claves JWT en el repositorio. El backend requiere que se configuren como variables de entorno.

## Tareas

- Campos: título (máximo 200), descripción opcional (máximo 500), categoría, prioridad (`BAJA`, `MEDIA`, `ALTA`), estado (`PENDIENTE`, `EN_PROGRESO`, `COMPLETADO`) y fecha opcional de vencimiento.
- Crear, editar, eliminar, filtrar por categoría/estado/rango y mover entre estados mediante el endpoint de estado.
- El historial filtra por mes de cierre y categoría e indica fecha y causa de cierre.
- Cuando una tarea abierta tiene fecha límite anterior al día actual, pasa a `COMPLETADO` con `closureReason = TIME_EXPIRED`; cuando el usuario la finaliza, se registra `USER_COMPLETED`. Reabrirla limpia `completedAt` y `closureReason`.
- El mock y el backend responden con la misma forma de tarea, campos de cierre, códigos HTTP y estructura de error definida en [`API.md`](API.md).

## Recordatorios

- Campos: título (máximo 200), descripción opcional (máximo 500), categoría, fecha-hora, recurrencia (`NINGUNA`, `DIARIA`, `SEMANAL`, `MENSUAL`) y tarea relacionada opcional.
- Crear, editar, eliminar, filtrar por categoría/estado/rango y pausar o reanudar explícitamente.
- Un recordatorio nuevo comienza activo. Su consulta o el paso de su hora no modifica `active`.
- Las repeticiones se representan en el calendario del frontend dentro del rango visible; el recurso persistido conserva su hora inicial y recurrencia.

## Categorías, colores e interfaz

- Categorías base: Trabajo, Vida General y Personal / Estudio.
- Se permiten categorías propias con nombre de 1–50 caracteres, color `#RRGGBB`, unicidad insensible a mayúsculas dentro de las categorías visibles del usuario y máximo 15 por usuario.
- No se permite eliminar una categoría base ni una categoría con tareas o recordatorios asociados (`409`). Una categoría propia ajena/inexistente se trata como `404`.
- El color de categoría aparece en tarjetas, insignias, filtros y vistas relacionadas.
- Prioridad alta se representa en rojo, media en amarillo y baja en verde, manteniendo texto/contraste para no depender solo del color.
- El calendario y el tablero tienen estados de carga/vacío y diseño adaptable a móvil.

## Contrato y errores

`docs/API.md` es la especificación de rutas, nombres/campos, validaciones, códigos y JSON de error. Errores HTTP usan `timestamp`, `status`, `message` y `path`. Códigos principales: `200`, `201`, `204`, `400`, `401`, `403`, `404`, `409` y `500`.

## Persistencia y base de datos

- `database/schema.sql` crea el esquema MySQL vigente; `database/data.sql` carga roles, categorías base y cuentas/datos de demostración.
- `database/migrations/V1_1__categories_and_task_closures.sql` actualiza instalaciones previas al esquema 1.1. Solo se ejecuta una vez y no sobre una base creada con el esquema actual.
- Hibernate valida el esquema (`ddl-auto=validate`); no es la herramienta de migración.
- Las fechas del contrato son ISO locales: `dueDate` como `yyyy-MM-dd`; fecha-hora sin zona horaria como `yyyy-MM-dd'T'HH:mm:ss`.

## Validación de entrega

- Pruebas automáticas: `npm run test:mock`, `npm run test:e2e` y `.\mvnw.cmd test`.
- Revisar la matriz automatizada y los casos de aceptación mock/API en [`PRUEBAS.md`](PRUEBAS.md).
- Antes de apagar el mock en un entorno con datos, validar backend, variables de entorno, CORS y migración SQL localmente.

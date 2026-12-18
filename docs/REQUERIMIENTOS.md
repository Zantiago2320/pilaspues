### Stack
Java 17 o 21, Spring Boot 3.x, Maven, Spring Web, Spring Data JPA, Spring Security con JWT (jjwt 0.12.x) y BCrypt, Jakarta Validation, Lombok. Base de datos MySQL 8 administrada con MySQL Workbench.

### Modelo de datos (con claves foráneas, índices, `created_at` y `updated_at`)
- `roles` (id, name: USER | ADMIN)
- `users` (id, full_name, email único, password_hash, role_id, enabled)
- `categories` (id, name: "Trabajo" | "Vida General" | "Personal / Estudio", color)
- `tasks` (id, title, description, status: PENDIENTE | EN_PROGRESO | COMPLETADO, priority: BAJA | MEDIA | ALTA, due_date, category_id, user_id)
- `reminders` (id, title, description, remind_at (fecha y hora), active BOOLEAN DEFAULT TRUE, recurrence: NINGUNA | DIARIA | SEMANAL | MENSUAL, category_id, user_id, task_id opcional)

Tareas y recordatorios son entidades independientes; un recordatorio puede ligarse opcionalmente a una tarea con `task_id`.

### Reglas de negocio
- Tres categorías: Trabajo, Vida General, Personal / Estudio.
- Los recordatorios permanecen siempre activos (`active = true` por defecto) hasta que el usuario los pause o elimine manualmente. Consultarlos nunca cambia su estado. Debe existir endpoint para pausar/reactivar.
- Cada usuario solo ve y modifica sus propias tareas y recordatorios (si no, 403).
- Rol USER: tiene datos de prueba precargados en las 3 categorías.
- Rol ADMIN: accede a estadísticas (tareas por estado, recordatorios activos por categoría, tareas por prioridad, actividad por usuario, tareas vencidas).
- El registro público SOLO crea usuarios con rol USER; el servidor ignora cualquier rol enviado por el cliente. El ADMIN existe únicamente por el seed.
- Endpoints `/api/admin/**` solo para ADMIN.

### API y errores
- CRUD de tareas y recordatorios con filtros (categoryId, status, active, rango de fechas), endpoint de estadísticas para admin, `POST /api/auth/register`, `POST /api/auth/login`.
- Usar DTOs (no exponer entidades) y validación con Jakarta Validation.
- `@RestControllerAdvice` global con JSON uniforme (timestamp, status, message, path) y códigos 200, 201, 400, 401, 403, 404, 500.
- CORS configurable con `CORS_ALLOWED_ORIGINS`.

### Base de datos y datos semilla
- `database/schema.sql` y `database/data.sql` listos para MySQL Workbench (`CREATE DATABASE IF NOT EXISTS`, utf8mb4).
- Seed: roles, las 3 categorías, 1 usuario USER (`usuario@demo.com` / `Usuario123*`), 1 usuario ADMIN (`admin@demo.com` / `Admin123*`), contraseñas ya hasheadas con BCrypt, al menos 12 tareas y 9 recordatorios para el USER repartidos en las 3 categorías y en los 3 estados, con prioridades variadas.
- Fechas relativas (`CURDATE()`, `DATE_ADD`, `NOW()`) para que el calendario siempre tenga datos actuales.
- `spring.jpa.hibernate.ddl-auto=validate` para que Hibernate no choque con los scripts.

### Configuración y despliegue
- `application.properties` con variables de entorno y valores por defecto para localhost: `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `CORS_ALLOWED_ORIGINS` (por defecto `http://localhost:5173`), `JWT_SECRET`, `JWT_EXPIRATION`.
- `application-prod.properties` preparado para la nube, sin credenciales en el código.
- `Dockerfile` multi-stage en la raíz del backend.
- Comentarios claros indicando dónde reemplazar credenciales al migrar la base de datos y desplegar en una capa gratuita (Oracle Cloud, Google Cloud Run u otra).

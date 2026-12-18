# Pilaspues

![Logo de Pilaspues](assets/logo-pilaspues.png)

Pilaspues es una aplicación web en español para organizar tareas, recordatorios y actividades por categoría. Su objetivo es ofrecer una experiencia visual sencilla para planificar el trabajo y la vida diaria: un tablero por estados, un calendario, categorías personalizables y reportes para administración.

El proyecto contiene un frontend estático y una API REST implementada con Spring Boot. El frontend puede funcionar sin backend ni base de datos mediante un mock persistente en `localStorage` (solo necesita un servidor estático para servir los archivos); ambas fuentes de datos comparten la misma interfaz para poder cambiar al backend con una bandera.

## Estado actual

- Frontend en HTML, CSS y JavaScript nativo, con vistas en `views/`.
- Modo local activado por defecto: `USE_MOCK = true` en `js/config.js`.
- Mock de API persistente: usuarios, categorías propias, tareas, recordatorios, sesión y contadores se almacenan en `localStorage`.
- Backend Java/Spring Boot y scripts MySQL presentes en el repositorio.
- Contrato funcional de la API documentado en [`docs/API.md`](docs/API.md). Ese documento es la referencia para rutas, JSON, validaciones y códigos HTTP.
- Las vistas implementadas son acceso/registro, inicio, categorías, calendario y reportes de administración.
- El alcance funcional actual llega a la Fase 4, bloque B; no iniciar la Fase 5 hasta que el propietario del proyecto lo indique.

> **Diferencia conocida entre contrato y backend:** el contrato y el mock cubren las categorías propias (`builtIn`, `POST` y `DELETE`) y `completedAt`. El backend Java y el esquema SQL actuales todavía no reflejan por completo esos cambios: `CategoryController` implementa solo `GET /api/categories`, la entidad y tabla `Category` no tienen propietario ni `builtIn`, y el modelo/tabla de tareas no incluyen `completedAt`. Por tanto, antes de cambiar `USE_MOCK` a `false`, hay que completar y probar esa migración en el backend. No se debe modificar el frontend para ocultar esa diferencia.

## Funcionalidades

### Cuenta y acceso

- Registro público que crea cuentas con rol `USER`.
- Inicio y cierre de sesión.
- Rutas protegidas en el cliente y navegación de reportes visible para el rol `ADMIN`.
- La autenticación real del backend usa JWT; en modo local el token es simulado.

### Tareas

- Crear, editar y eliminar tareas.
- Estados `PENDIENTE`, `EN_PROGRESO` y `COMPLETADO`.
- Prioridades `BAJA`, `MEDIA` y `ALTA`.
- Categoría obligatoria, descripción opcional y fecha de vencimiento opcional.
- Tablero Kanban con arrastrar y soltar, además de selector de estado para pantallas táctiles.
- Indicador de tareas vencidas; el vencimiento no elimina ni cambia el estado de una tarea.
- El contrato contempla `completedAt` para registrar cuándo una tarea pasa a completada.

### Recordatorios

- Crear, editar, pausar, reanudar y eliminar recordatorios.
- Fecha y hora, categoría, descripción opcional y recurrencia `NINGUNA`, `DIARIA`, `SEMANAL` o `MENSUAL`.
- Asociación opcional con una tarea del mismo usuario.
- Se crean activos; consultar un recordatorio no cambia su estado. Solo una acción explícita lo pausa o reanuda.
- El calendario genera las ocurrencias recurrentes dentro del rango visible.

### Categorías

- Tres categorías base: Trabajo, Vida General y Personal / Estudio.
- Categorías propias del usuario con nombre y color; no se comparten con otras cuentas.
- Las categorías base no se pueden eliminar. Una categoría propia tampoco se puede eliminar mientras tenga tareas o recordatorios asociados.
- La vista de categoría filtra tareas por prioridad y búsqueda, y permite gestionar sus elementos.
- La categoría seleccionada se guarda en `?category=ID` para conservar y compartir la vista.

### Inicio, calendario y administración

- Inicio: métricas de tareas por estado, tareas vencidas y recordatorios activos; listas y tablero.
- Calendario: FullCalendar 6.1.15 por CDN, idioma español, vistas de mes/semana/lista, filtros por categoría y tipo, y creación/edición desde eventos y fechas.
- Administración: estadísticas globales de tareas por estado/prioridad, recordatorios activos por categoría, actividad por usuario y tareas vencidas. La API reserva `/api/admin/stats` al rol `ADMIN`.
- Modales reutilizables accesibles, confirmación propia para acciones destructivas y notificaciones toast.

## Arquitectura

```mermaid
flowchart LR
    Browser["Navegador"]
    Views["Vistas HTML<br/>views/*.html"]
    Pages["Controladores de página<br/>js/pages/*.js"]
    UI["UI compartida<br/>ui.js · modal.js"]
    API["js/api.js<br/>interfaz get/post/put/patch/del"]
    Config["js/config.js<br/>USE_MOCK · API_BASE_URL"]
    Mock["js/mock-api.js<br/>reglas del contrato + localStorage"]
    HTTP["fetch + JWT"]
    Backend["API Spring Boot<br/>localhost:8080"]
    DB[("MySQL<br/>pilaspues_db")]

    Browser --> Views --> Pages
    Pages --> UI
    Pages --> API
    API --> Config
    Config -->|USE_MOCK = true| Mock
    Mock -->|pilaspues_*| Browser
    Config -->|USE_MOCK = false| HTTP
    HTTP --> Backend --> DB
```

La regla clave de integración es que las páginas solo consumen `js/api.js`. No deben leer ni escribir directamente `localStorage`, ni hacer `fetch` directamente: así la interfaz permanece igual al cambiar el origen de datos.

### Diagramas de dominio

El siguiente modelo representa el contrato objetivo de la API, incluidas las categorías propias. La implementación actual de MySQL aún debe migrarse para cubrir esas propiedades.

```mermaid
erDiagram
    ROLE ||--o{ USER : asigna
    USER ||--o{ TASK : posee
    USER ||--o{ REMINDER : posee
    USER ||--o{ CATEGORY : crea
    CATEGORY ||--o{ TASK : clasifica
    CATEGORY ||--o{ REMINDER : clasifica
    TASK o|--o{ REMINDER : "puede vincularse"

    ROLE {
        long id
        string name "USER o ADMIN"
    }
    USER {
        long id
        string fullName
        string email
        string passwordHash
        long roleId
    }
    CATEGORY {
        long id
        string name
        string color
        boolean builtIn
        long ownerUserId "nulo para categorías base"
    }
    TASK {
        long id
        string title
        string description
        string status
        string priority
        date dueDate
        datetime completedAt
        long categoryId
        long userId
    }
    REMINDER {
        long id
        string title
        string description
        datetime remindAt
        boolean active
        string recurrence
        long categoryId
        long userId
        long taskId "opcional"
    }
```

### Flujo de datos

```mermaid
sequenceDiagram
    actor U as Usuario
    participant V as Vista HTML
    participant P as js/pages
    participant A as js/api.js
    participant M as mock-api.js
    participant L as localStorage

    U->>V: crea o actualiza una tarea
    V->>P: evento del formulario/modal
    P->>A: post/put/patch("/api/...")
    A->>M: delega si USE_MOCK=true
    M->>L: lee y persiste datos pilaspues_*
    M-->>P: JSON con la forma de API.md
    P-->>V: toast y refresco de la vista
```

### Capas del backend

El backend sigue una separación convencional por capas: los controladores exponen rutas REST, los DTO validan y definen las formas JSON, los servicios contienen reglas de negocio, los repositorios usan Spring Data JPA y las entidades se mapean a MySQL. Spring Security filtra JWT y aplica roles; el manejador global convierte errores en el JSON uniforme del contrato.

```text
HTTP request
  -> SecurityConfig / JwtAuthenticationFilter
  -> Controller
  -> Request DTO + Jakarta Validation
  -> Service
  -> Repository (Spring Data JPA)
  -> Entity
  -> MySQL

Exception -> ApiExceptionHandler -> { timestamp, status, message, path }
```

## Estructura del repositorio

```text
.
├── index.html                 # Redirige a la vista de inicio de sesión
├── views/                     # Documentos HTML (sin lógica ni estilos inline)
│   ├── index.html             # Inicio de sesión
│   ├── register.html
│   ├── dashboard.html
│   ├── category.html
│   ├── calendar.html
│   └── admin.html
├── css/                       # Estilos separados por propósito
│   ├── variables.css          # Tokens de color, superficie y espaciado
│   ├── base.css
│   ├── layout.css
│   ├── components.css         # Componentes, modales y toasts compartidos
│   ├── auth.css
│   ├── board.css
│   ├── calendar.css
│   └── admin.css
├── js/
│   ├── config.js              # Bandera de modo y URL base del backend
│   ├── api.js                 # Fachada común para las peticiones
│   ├── mock-api.js            # API local compatible con el contrato
│   ├── auth.js                # Sesión del navegador y guards de acceso
│   ├── ui.js                  # Shell, modo local, toasts y utilidades
│   ├── modal.js               # Formularios y confirmaciones accesibles
│   └── pages/
│       ├── login.js
│       ├── register.js
│       ├── dashboard.js
│       ├── category.js
│       ├── calendar.js
│       └── admin.js
├── docs/
│   ├── API.md                 # Contrato autoritativo de rutas y respuestas
│   └── REQUERIMIENTOS.md      # Requerimientos y decisiones iniciales
├── database/
│   ├── schema.sql             # Esquema MySQL actual
│   └── data.sql               # Datos de demostración actuales
├── src/main/java/             # Backend Spring Boot
├── src/main/resources/        # Configuración local y de producción
└── pom.xml                    # Dependencias y build Maven
```

### Tecnologías

| Parte | Tecnologías |
|---|---|
| Frontend | HTML5, CSS, JavaScript ES modules, Web Storage API |
| Calendario | FullCalendar 6.1.15 desde jsDelivr |
| Backend | Java 17, Spring Boot 3.5.8, Spring Web, Spring Data JPA, Spring Security, Jakarta Validation |
| Seguridad | JWT con JJWT 0.12.6 y contraseñas BCrypt |
| Persistencia de backend | MySQL, MySQL Connector/J y Maven |

## Modelo de datos y reglas

- **Usuario:** nombre, correo único, contraseña almacenada con hash BCrypt en backend y rol `USER` o `ADMIN`.
- **Categoría:** nombre y color hexadecimal. El contrato distingue las tres categorías base compartidas (`builtIn: true`) de las personalizadas por usuario (`builtIn: false`).
- **Tarea:** título (máximo 200), descripción (máximo 500), categoría, estado, prioridad, vencimiento opcional y fechas de creación/actualización.
- **Recordatorio:** título, descripción, categoría, fecha-hora, recurrencia, estado activo y asociación opcional a una tarea.
- Todos los recursos de usuario son privados. En el contrato vigente, un recurso ajeno o inexistente responde `404`.
- Una tarea vencida sigue siendo la misma tarea; estar vencida es una condición calculada a partir de la fecha y del estado.
- El histórico se calcula a partir de tareas completadas, vencidas y recordatorios pasados; no es una operación destructiva.

Los nombres exactos de campos, rutas, formatos de fecha, respuestas y errores están en [`docs/API.md`](docs/API.md). Si este README y ese contrato difieren, prevalece `API.md`.

## Ejecutar en modo local (sin backend)

No requiere Node, npm ni base de datos. Se necesita un navegador moderno y un servidor estático local para que funcionen los módulos ES.

1. Confirma que `USE_MOCK` en `js/config.js` sea `true`.
2. Desde la raíz del proyecto inicia un servidor estático. Por ejemplo:

   ```bash
   python -m http.server 5173
   ```

3. Abre `http://localhost:5173/` y se redirigirá al inicio de sesión.
4. Inicia sesión con una cuenta de ejemplo:

   | Rol | Correo | Contraseña |
   |---|---|---|
   | USER | `usuario@demo.com` | `Usuario123*` |
   | ADMIN | `admin@demo.com` | `Admin123*` |

El mock siembra sus datos la primera vez y los conserva en el almacenamiento local del navegador bajo claves `pilaspues_*`. Los datos son propios del navegador y del origen (protocolo, host y puerto): si cambias de puerto o navegador, se verá otro almacenamiento. El botón **Restablecer datos de ejemplo**, visible en modo local, borra esas claves y vuelve a sembrar.

FullCalendar se carga desde jsDelivr; para ver el calendario con sus controles se necesita conexión al CDN.

## Ejecutar el backend

Requisitos: JDK 17 y MySQL compatible con la configuración del proyecto.

1. Crea y carga la base ejecutando `database/schema.sql` y luego `database/data.sql` en MySQL.
2. Configura conexión y secretos mediante variables de entorno. Para desarrollo local, `application.properties` define valores por defecto para MySQL local; la contraseña se debe proporcionar con `SPRING_DATASOURCE_PASSWORD`.
3. En Windows, inicia Spring Boot desde la raíz:

   ```powershell
   .\mvnw.cmd spring-boot:run
   ```

4. El backend escucha por defecto en `http://localhost:8080`.
5. Si el frontend se sirve en otro origen, configura `CORS_ALLOWED_ORIGINS` con ese origen. El valor local por defecto es `http://localhost:5173`.

Para usar el backend desde el frontend, cambia `USE_MOCK` a `false` en `js/config.js` y ajusta `API_BASE_URL` si el backend no está en `http://localhost:8080`. Antes de hacerlo, resuelve la diferencia de versión descrita en **Estado actual**. Para despliegues, define `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `CORS_ALLOWED_ORIGINS`, `JWT_SECRET` y, opcionalmente, `JWT_EXPIRATION`; no uses secretos de desarrollo.

## API resumida

La API JSON está bajo `/api`:

| Área | Rutas principales |
|---|---|
| Auth | `POST /api/auth/login`, `POST /api/auth/register` |
| Categorías | `GET /api/categories`, `POST /api/categories`, `DELETE /api/categories/{id}` |
| Tareas | `GET/POST /api/tasks`, `GET/PUT/DELETE /api/tasks/{id}`, `PATCH /api/tasks/{id}/status` |
| Recordatorios | `GET/POST /api/reminders`, `GET/PUT/DELETE /api/reminders/{id}`, `PATCH /api/reminders/{id}/pause`, `PATCH /api/reminders/{id}/resume` |
| Administración | `GET /api/admin/stats` (solo `ADMIN`) |

Los filtros documentados son `categoryId`, `status`, `active`, `from` y `to`, según el recurso. Los errores siguen el formato `{ "timestamp", "status", "message", "path" }`. Consulta [`docs/API.md`](docs/API.md) para contratos completos, campos obligatorios y ejemplos.

## Convenciones para cambios

- Mantener HTML, CSS y JavaScript separados: sin `style=""`, bloques `<style>` ni `onclick` en HTML.
- Las páginas deben llamar a la API mediante `js/api.js`; no acoplar la interfaz al mock o a `fetch`.
- Seguir las rutas, nombres de campos, validaciones, códigos y errores de `docs/API.md`.
- Mantener el tema visual morado y los patrones compartidos de `modal.js`, `ui.js` y los CSS existentes.
- Crear elementos DOM con APIs seguras (`textContent` para texto del usuario); no interpolar texto del usuario en HTML.
- Al cambiar la persistencia, mantener el prefijo `pilaspues_` y tratar errores de lectura/escritura explícitamente.
- FullCalendar está fijado a la versión CDN `6.1.15`; no requiere npm.
- El proyecto está en español. Preservar idioma, accesibilidad, navegación por teclado y diseño responsivo.

## Validaciones útiles

Comprobar sintaxis de todos los módulos JavaScript:

```powershell
Get-ChildItem .\js -Recurse -Filter *.js | ForEach-Object { node --check $_.FullName }
```

Revisar whitespace en los cambios:

```bash
git diff --check
```

Flujos manuales de aceptación recomendados: login USER y ADMIN; registro; persistencia después de navegar y recargar; CRUD de tareas y recordatorios; pausa/reanudación explícita; categorías propias aisladas por usuario; acceso USER denegado a reportes; calendario con recurrencias; y restablecimiento de los datos locales.

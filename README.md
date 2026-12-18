# Pilaspues

<p align="center">
  <img src="assets/logo-pilaspues.png" alt="Logo de Pilaspues" width="180">
</p>

**Pilaspues** es una aplicación para organizar tareas y recordatorios por categorías. Está diseñada como un frontend web estático que puede trabajar primero con datos locales y luego conectarse a una API REST con Spring Boot y MySQL. La prioridad actual es el desarrollo y la ejecución local; el despliegue en la nube queda fuera de esta etapa.

## Funcionalidades

- Registro e inicio de sesión con roles `USER` y `ADMIN`.
- Tablero Kanban de tareas con prioridades, fechas límite y cambio de estado.
- Cierre automático de tareas abiertas cuya fecha límite ya pasó. El historial diferencia `USER_COMPLETED` de `TIME_EXPIRED`.
- Recordatorios con fecha y hora, recurrencia, tarea relacionada opcional, y acciones explícitas para pausar y reanudar.
- Tres categorías base y categorías personalizadas por usuario, con colores propios.
- Calendario con tareas, recordatorios y filtros; el cliente expande visualmente las repeticiones dentro del rango mostrado.
- Historial filtrable por mes de cierre y categoría.
- Estadísticas administrativas; acceso exclusivo al rol `ADMIN`.

## Arquitectura

```mermaid
flowchart LR
    Browser["Navegador<br>HTML + CSS + módulos JS"] --> Facade["js/api.js<br>fachada única de datos"]
    Facade -->|USE_MOCK = true| Mock["js/mock-api.js<br>localStorage"]
    Facade -->|USE_MOCK = false| REST["API REST"]
    REST --> Security["Spring Security<br>JWT + roles"]
    Security --> Services["Controladores y servicios<br>Spring Boot"]
    Services --> MySQL[("MySQL")]
```

### Modelo de datos

```mermaid
erDiagram
    ROLES ||--o{ USERS : asigna
    USERS ||--o{ CATEGORIES : crea
    USERS ||--o{ TASKS : posee
    USERS ||--o{ REMINDERS : posee
    CATEGORIES ||--o{ TASKS : clasifica
    CATEGORIES ||--o{ REMINDERS : clasifica
    TASKS o|--o{ REMINDERS : relaciona

    ROLES {
        bigint id PK
        string name
    }
    USERS {
        bigint id PK
        string full_name
        string email UK
        string password_hash
        bigint role_id FK
    }
    CATEGORIES {
        bigint id PK
        string name
        string color
        boolean built_in
        bigint owner_user_id FK
    }
    TASKS {
        bigint id PK
        string title
        string status
        string priority
        date due_date
        datetime completed_at
        string closure_reason
        bigint category_id FK
        bigint user_id FK
    }
    REMINDERS {
        bigint id PK
        string title
        datetime remind_at
        boolean active
        string recurrence
        bigint category_id FK
        bigint user_id FK
        bigint task_id FK
    }
```

Las categorías base son compartidas. Las categorías propias incluyen `owner_user_id` y solo aparecen para su propietario. Tareas y recordatorios siempre pertenecen a un usuario; las consultas y mutaciones del backend filtran por ese propietario. La respuesta para un recurso ajeno o inexistente es `404`.

### Flujo de cierre de una tarea

```mermaid
sequenceDiagram
    actor Usuario
    participant UI as Frontend
    participant API as js/api.js
    participant Servicio as TaskService
    participant DB as MySQL o localStorage
    Usuario->>UI: Completa tarea o llega la fecha límite
    UI->>API: PATCH de estado (o petición de tareas)
    API->>Servicio: Petición autenticada (backend)
    Servicio->>DB: Guarda COMPLETADO, completedAt y closureReason
    DB-->>UI: USER_COMPLETED o TIME_EXPIRED
    UI-->>Usuario: Muestra el motivo en tablero e historial
```

## Estructura

```text
assets/                  Logo e iconos
css/                     Estilos por superficie y componentes
database/                Esquema, datos iniciales y migraciones SQL
docs/                    Contrato API, requisitos y pruebas
js/
  api.js                 Fachada de datos usada por las páginas
  mock-api.js            API local simulada y persistida en el navegador
  modal.js, ui.js         Componentes e interfaz compartidos
  pages/                 Controladores JavaScript por vista
views/                   Documentos HTML de cada página
src/main/java/           API REST, seguridad, entidades y servicios Spring
src/main/resources/      Configuración de Spring Boot
src/test/java/           Pruebas Java
tests/                   Pruebas del mock y flujos Playwright
```

## Ejecución local: frontend con mock

El modo local está habilitado por defecto en `js/config.js` (`USE_MOCK = true`). Los usuarios, categorías, tareas, recordatorios, contadores y sesión se guardan bajo claves `pilaspues_*` en `localStorage`; los datos de ejemplo se crean en la primera ejecución del navegador.

Desde la raíz del repositorio inicia un servidor estático:

```powershell
python -m http.server 5173
```

Abre <http://localhost:5173/views/index.html>. Cuentas de demostración:

| Rol | Correo | Contraseña |
|---|---|---|
| `USER` | `usuario@demo.com` | `Usuario123*` |
| `ADMIN` | `admin@demo.com` | `Admin123*` |

El botón **Restablecer datos de ejemplo** elimina los datos locales de Pilaspues y vuelve a sembrar los valores iniciales para el navegador actual.

## Ejecución local: backend y MySQL

Requisitos: Java 17 o 21, Maven Wrapper incluido, Node.js/npm para las pruebas de frontend y MySQL 8.

1. En MySQL Workbench ejecuta `database/schema.sql` y después `database/data.sql`. Para una base existente con el esquema anterior, revisa el supuesto indicado al inicio de `database/migrations/V1_1__categories_and_task_closures.sql` y ejecuta esa migración **una sola vez** antes de iniciar la versión nueva. No ejecutes la migración sobre una base ya creada con `schema.sql` actual.
2. Configura variables locales en PowerShell. No guardes sus valores reales en el repositorio:

   ```powershell
   $env:SPRING_DATASOURCE_URL = "jdbc:mysql://localhost:3306/pilaspues_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
   $env:SPRING_DATASOURCE_USERNAME = "tu_usuario_mysql"
   $env:SPRING_DATASOURCE_PASSWORD = "tu_contraseña_mysql"
   $secretBytes = New-Object byte[] 32
   $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
   $rng.GetBytes($secretBytes)
   $env:JWT_SECRET = [Convert]::ToBase64String($secretBytes)
   $env:CORS_ALLOWED_ORIGINS = "http://localhost:5173"
   ```

3. En otra terminal, desde la raíz, inicia el backend:

   ```powershell
   .\mvnw.cmd spring-boot:run
   ```

4. Cambia `USE_MOCK` a `false` en `js/config.js`, deja `API_BASE_URL` apuntando a `http://localhost:8080` y recarga el frontend. Para volver al mock, cambia la bandera a `true`.

El backend requiere `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` y `JWT_SECRET`; no se incluyen valores de producción como fallback. Las cuentas SQL de demostración son datos de seed local, no credenciales para un despliegue público.

Consulta [`docs/API.md`](docs/API.md) para rutas, validaciones, códigos HTTP y formato uniforme de error. Las fechas `dueDate` son fechas locales ISO; el resto de fechas-hora del contrato tampoco lleva sufijo de zona horaria.

## Pruebas

```powershell
npm ci
npm run test:mock
```

Las pruebas de interfaz usan Playwright y Chromium. Con Chrome instalado en la ruta habitual de Windows:

```powershell
$env:CHROME_BIN = "C:\Program Files\Google\Chrome\Application\chrome.exe"
npm run test:e2e
```

Si no tienes Chrome instalado, instala el navegador de Playwright una vez con `npx playwright install chromium`. Pruebas del backend:

```powershell
.\mvnw.cmd test
```

La cobertura automatizada y los casos restantes para comparar mock y API están en [`docs/PRUEBAS.md`](docs/PRUEBAS.md). Las pruebas Java ejercitan endpoints HTTP sobre H2; la compatibilidad final con MySQL local sigue requiriendo repetir los casos de aceptación allí.

## Estado y alcance

El mock y la experiencia local están disponibles. El contrato de `docs/API.md`, las entidades/servicios Spring, el SQL de creación y las semillas se han ampliado para categorías propias y cierres con motivo. Antes de usar `USE_MOCK = false` con una base existente, aplica la migración documentada y valida los endpoints con las pruebas/manuales de `docs/PRUEBAS.md`. El despliegue en la nube y la configuración de producción no forman parte del alcance actual.

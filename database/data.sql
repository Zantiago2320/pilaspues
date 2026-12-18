USE pilaspues_db;

INSERT INTO roles (id, name)
VALUES (1, 'USER'), (2, 'ADMIN')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO categories (id, name, color, built_in, owner_user_id)
VALUES
    (1, 'Trabajo', '#4F46E5', TRUE, NULL),
    (2, 'Vida General', '#16A34A', TRUE, NULL),
    (3, 'Personal / Estudio', '#EA580C', TRUE, NULL)
ON DUPLICATE KEY UPDATE
    name = VALUES(name),
    color = VALUES(color),
    built_in = VALUES(built_in),
    owner_user_id = VALUES(owner_user_id);

INSERT INTO users (id, full_name, email, password_hash, role_id, enabled)
VALUES
    (1, 'Usuario Demo', 'usuario@demo.com', '$2a$10$Ni41dBToR08h4a2C5KeJY.vDCKRuGTRStFTtBc/iSL0/nDyGbEp1y', 1, TRUE),
    (2, 'Administrador Demo', 'admin@demo.com', '$2a$10$tcGT7M5D29DwndxlgfAxbOrcPXTDHsH7YGtRtJMW.sECcHTaV75HW', 2, TRUE)
ON DUPLICATE KEY UPDATE
    full_name = VALUES(full_name),
    password_hash = VALUES(password_hash),
    role_id = VALUES(role_id),
    enabled = VALUES(enabled);

INSERT INTO tasks (id, title, description, status, priority, due_date, completed_at, closure_reason, category_id, user_id)
VALUES
    (1, 'Preparar informe semanal', 'Consolidar avances y pendientes del equipo.', 'PENDIENTE', 'ALTA', DATE_ADD(CURDATE(), INTERVAL 2 DAY), NULL, NULL, 1, 1),
    (2, 'Revisar propuesta del cliente', 'Leer la propuesta y anotar observaciones.', 'EN_PROGRESO', 'MEDIA', DATE_ADD(CURDATE(), INTERVAL 1 DAY), NULL, NULL, 1, 1),
    (3, 'Organizar archivos del proyecto', 'Ordenar documentos compartidos por versión.', 'COMPLETADO', 'BAJA', CURDATE(), NOW(), 'USER_COMPLETED', 1, 1),
    (4, 'Planificar reunión de equipo', 'Definir agenda y confirmar participantes.', 'PENDIENTE', 'MEDIA', DATE_ADD(CURDATE(), INTERVAL 5 DAY), NULL, NULL, 1, 1),
    (5, 'Pagar servicio de internet', 'Revisar la factura y realizar el pago mensual.', 'PENDIENTE', 'ALTA', DATE_ADD(CURDATE(), INTERVAL 3 DAY), NULL, NULL, 2, 1),
    (6, 'Comprar mercado', 'Preparar la lista de compras para la semana.', 'EN_PROGRESO', 'BAJA', DATE_ADD(CURDATE(), INTERVAL 1 DAY), NULL, NULL, 2, 1),
    (7, 'Agendar cita médica', 'Confirmar disponibilidad para control general.', 'COMPLETADO', 'MEDIA', DATE_SUB(CURDATE(), INTERVAL 1 DAY), NOW(), 'USER_COMPLETED', 2, 1),
    (8, 'Organizar espacio de trabajo', 'Guardar materiales y despejar el escritorio.', 'PENDIENTE', 'BAJA', DATE_ADD(CURDATE(), INTERVAL 7 DAY), NULL, NULL, 2, 1),
    (9, 'Estudiar fundamentos de Spring', 'Repasar inyección de dependencias y controladores.', 'EN_PROGRESO', 'ALTA', DATE_ADD(CURDATE(), INTERVAL 2 DAY), NULL, NULL, 3, 1),
    (10, 'Terminar ejercicio de bases de datos', 'Completar consultas y validar relaciones.', 'PENDIENTE', 'MEDIA', DATE_ADD(CURDATE(), INTERVAL 4 DAY), NULL, NULL, 3, 1),
    (11, 'Leer capítulo de seguridad web', 'Tomar notas de autenticación y autorización.', 'COMPLETADO', 'BAJA', DATE_SUB(CURDATE(), INTERVAL 2 DAY), NOW(), 'USER_COMPLETED', 3, 1),
    (12, 'Preparar presentación del curso', 'Crear diapositivas para la próxima exposición.', 'PENDIENTE', 'ALTA', DATE_ADD(CURDATE(), INTERVAL 6 DAY), NULL, NULL, 3, 1)
ON DUPLICATE KEY UPDATE
    title = VALUES(title),
    description = VALUES(description),
    status = VALUES(status),
    priority = VALUES(priority),
    due_date = VALUES(due_date),
    completed_at = VALUES(completed_at),
    closure_reason = VALUES(closure_reason),
    category_id = VALUES(category_id),
    user_id = VALUES(user_id);

INSERT INTO reminders (id, title, description, remind_at, active, recurrence, category_id, user_id, task_id)
VALUES
    (1, 'Enviar informe semanal', 'Recordatorio para compartir el informe con el equipo.', DATE_ADD(NOW(), INTERVAL 1 DAY), TRUE, 'NINGUNA', 1, 1, 1),
    (2, 'Revisar propuesta', 'Reservar un espacio para terminar la revisión.', DATE_ADD(NOW(), INTERVAL 4 HOUR), TRUE, 'NINGUNA', 1, 1, 2),
    (3, 'Reunión de seguimiento', 'Revisar avances y próximos pasos.', DATE_ADD(NOW(), INTERVAL 3 DAY), TRUE, 'SEMANAL', 1, 1, 4),
    (4, 'Pagar factura de internet', 'Verificar que el pago quede confirmado.', DATE_ADD(NOW(), INTERVAL 2 DAY), TRUE, 'MENSUAL', 2, 1, 5),
    (5, 'Comprar productos de la semana', 'Consultar la lista antes de salir.', DATE_ADD(NOW(), INTERVAL 1 DAY), TRUE, 'SEMANAL', 2, 1, 6),
    (6, 'Hacer pausa y estiramientos', 'Tomar una pausa breve durante el día.', DATE_ADD(NOW(), INTERVAL 5 HOUR), TRUE, 'DIARIA', 2, 1, NULL),
    (7, 'Repasar Spring', 'Practicar los conceptos revisados en clase.', DATE_ADD(NOW(), INTERVAL 6 HOUR), TRUE, 'DIARIA', 3, 1, 9),
    (8, 'Entregar ejercicio de bases de datos', 'Confirmar la entrega antes de la fecha límite.', DATE_ADD(NOW(), INTERVAL 3 DAY), TRUE, 'NINGUNA', 3, 1, 10),
    (9, 'Preparar exposición', 'Revisar diapositivas y practicar la presentación.', DATE_ADD(NOW(), INTERVAL 5 DAY), TRUE, 'NINGUNA', 3, 1, 12)
ON DUPLICATE KEY UPDATE
    title = VALUES(title),
    description = VALUES(description),
    remind_at = VALUES(remind_at),
    active = VALUES(active),
    recurrence = VALUES(recurrence),
    category_id = VALUES(category_id),
    user_id = VALUES(user_id),
    task_id = VALUES(task_id);

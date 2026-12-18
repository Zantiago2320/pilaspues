CREATE DATABASE IF NOT EXISTS pilaspues_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;

USE pilaspues_db;

CREATE TABLE IF NOT EXISTS roles (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(20) NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT uk_roles_name UNIQUE (name),
    CONSTRAINT chk_roles_name CHECK (name IN ('USER', 'ADMIN'))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(190) NOT NULL,
    password_hash VARCHAR(60) NOT NULL,
    role_id BIGINT NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT uk_users_email UNIQUE (email),
    KEY idx_users_role_id (role_id),
    CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL,
    color VARCHAR(7) NOT NULL,
    built_in BOOLEAN NOT NULL DEFAULT FALSE,
    owner_user_id BIGINT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT uk_categories_owner_name UNIQUE (owner_user_id, name),
    KEY idx_categories_owner_user_id (owner_user_id),
    CONSTRAINT fk_categories_owner FOREIGN KEY (owner_user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tasks (
    id BIGINT NOT NULL AUTO_INCREMENT,
    title VARCHAR(200) NOT NULL,
    description TEXT NULL,
    status VARCHAR(20) NOT NULL,
    priority VARCHAR(10) NOT NULL,
    due_date DATE NULL,
    completed_at DATETIME(6) NULL,
    closure_reason VARCHAR(20) NULL,
    category_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY idx_tasks_category_id (category_id),
    KEY idx_tasks_user_id (user_id),
    KEY idx_tasks_status (status),
    KEY idx_tasks_priority (priority),
    KEY idx_tasks_due_date (due_date),
    KEY idx_tasks_user_category (user_id, category_id),
    CONSTRAINT fk_tasks_category FOREIGN KEY (category_id) REFERENCES categories (id),
    CONSTRAINT fk_tasks_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_tasks_status CHECK (status IN ('PENDIENTE', 'EN_PROGRESO', 'COMPLETADO')),
    CONSTRAINT chk_tasks_priority CHECK (priority IN ('BAJA', 'MEDIA', 'ALTA')),
    CONSTRAINT chk_tasks_closure_reason CHECK (closure_reason IN ('USER_COMPLETED', 'TIME_EXPIRED') OR closure_reason IS NULL)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reminders (
    id BIGINT NOT NULL AUTO_INCREMENT,
    title VARCHAR(200) NOT NULL,
    description TEXT NULL,
    remind_at DATETIME(6) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    recurrence VARCHAR(10) NOT NULL DEFAULT 'NINGUNA',
    category_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    task_id BIGINT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY idx_reminders_category_id (category_id),
    KEY idx_reminders_user_id (user_id),
    KEY idx_reminders_task_id (task_id),
    KEY idx_reminders_active (active),
    KEY idx_reminders_remind_at (remind_at),
    KEY idx_reminders_user_category (user_id, category_id),
    CONSTRAINT fk_reminders_category FOREIGN KEY (category_id) REFERENCES categories (id),
    CONSTRAINT fk_reminders_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_reminders_task FOREIGN KEY (task_id) REFERENCES tasks (id) ON DELETE SET NULL,
    CONSTRAINT chk_reminders_recurrence CHECK (recurrence IN ('NINGUNA', 'DIARIA', 'SEMANAL', 'MENSUAL'))
) ENGINE=InnoDB;

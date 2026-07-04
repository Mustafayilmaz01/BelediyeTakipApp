-- ==============================================
-- V1__init_schema.sql
-- Belediye Ticket Sistemi - Ana Şema
-- ==============================================

CREATE TABLE departments (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    code        VARCHAR(20)  NOT NULL UNIQUE,
    description TEXT,
    active      BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE TABLE users (
    id              BIGSERIAL PRIMARY KEY,
    username        VARCHAR(50)  NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    full_name       VARCHAR(100) NOT NULL,
    email           VARCHAR(100) NOT NULL UNIQUE,
    role            VARCHAR(20)  NOT NULL CHECK (role IN ('REQUESTER','WORKER','ADMIN')),
    department_id   BIGINT       REFERENCES departments(id) ON DELETE SET NULL,
    active          BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP    NOT NULL DEFAULT NOW(),
    last_login      TIMESTAMP
);

CREATE TABLE tickets (
    id               BIGSERIAL PRIMARY KEY,
    title            VARCHAR(200) NOT NULL,
    description      TEXT,
    status           VARCHAR(30)  NOT NULL DEFAULT 'WAITING'
                         CHECK (status IN ('WAITING','ASSIGNED','IN_PROGRESS','TESTING','DONE','CANCELLED')),
    priority         VARCHAR(20)  NOT NULL DEFAULT 'MEDIUM'
                         CHECK (priority IN ('LOW','MEDIUM','HIGH','URGENT')),
    requester_id     BIGINT       NOT NULL REFERENCES users(id),
    assigned_user_id BIGINT       REFERENCES users(id),
    department_id    BIGINT       NOT NULL REFERENCES departments(id),
    closing_note     TEXT,
    created_at       TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMP    NOT NULL DEFAULT NOW(),
    closed_at        TIMESTAMP
);

CREATE TABLE ticket_comments (
    id         BIGSERIAL PRIMARY KEY,
    ticket_id  BIGINT    NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    user_id    BIGINT    NOT NULL REFERENCES users(id),
    comment    TEXT      NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE ticket_history (
    id         BIGSERIAL PRIMARY KEY,
    ticket_id  BIGINT      NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    old_status VARCHAR(30),
    new_status VARCHAR(30) NOT NULL,
    changed_by BIGINT      NOT NULL REFERENCES users(id),
    changed_at TIMESTAMP   NOT NULL DEFAULT NOW(),
    note       TEXT
);

CREATE TABLE ticket_attachments (
    id          BIGSERIAL PRIMARY KEY,
    ticket_id   BIGINT       NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    uploaded_by BIGINT       NOT NULL REFERENCES users(id),
    file_name   VARCHAR(255) NOT NULL,
    file_path   VARCHAR(500) NOT NULL,
    file_size   BIGINT,
    mime_type   VARCHAR(100),
    uploaded_at TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- İndeksler
CREATE INDEX idx_tickets_requester   ON tickets(requester_id);
CREATE INDEX idx_tickets_assigned    ON tickets(assigned_user_id);
CREATE INDEX idx_tickets_department  ON tickets(department_id);
CREATE INDEX idx_tickets_status      ON tickets(status);
CREATE INDEX idx_tickets_priority    ON tickets(priority);
CREATE INDEX idx_comments_ticket     ON ticket_comments(ticket_id);
CREATE INDEX idx_history_ticket      ON ticket_history(ticket_id);
CREATE INDEX idx_users_department    ON users(department_id);
CREATE INDEX idx_users_role          ON users(role);

-- updated_at otomatik güncelleme fonksiyonu
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tickets_updated_at
    BEFORE UPDATE ON tickets
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

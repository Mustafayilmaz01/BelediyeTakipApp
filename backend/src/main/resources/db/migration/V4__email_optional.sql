-- V4__email_optional.sql
-- email zorunlulugunu kaldir, unique index partial yap

ALTER TABLE users ALTER COLUMN email DROP NOT NULL;

-- Eski unique constraint'i kaldir (isim degisebilir, her ikisini dene)
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_email_key;
ALTER TABLE users DROP CONSTRAINT IF EXISTS uq_users_email;

-- Sadece dolu email'ler unique olmali (NULL'lar birden fazla olabilir)
DROP INDEX IF EXISTS users_email_unique;
CREATE UNIQUE INDEX users_email_unique
    ON users (email)
    WHERE email IS NOT NULL AND email <> '';

-- V3__test_users.sql
-- Test kullanicilari: talep_eden ve muhendis
-- Sifre: Test1234! ($2a$ prefix - jBCrypt uyumlu)

INSERT INTO users (username, password_hash, full_name, email, role, department_id)
VALUES
    ('talep_eden',
     '$2a$12$Z3qvp0QZ.4FK5yCww/U4geyNQHQ9LcNBNRoqdTNFBaw2xZvg3jrfy',
     'Test Talep Eden',
     'talep@belediye.tr',
     'REQUESTER',
     1),
    ('muhendis',
     '$2a$12$Z3qvp0QZ.4FK5yCww/U4geyNQHQ9LcNBNRoqdTNFBaw2xZvg3jrfy',
     'Test Muhendis',
     'muhendis@belediye.tr',
     'WORKER',
     1);

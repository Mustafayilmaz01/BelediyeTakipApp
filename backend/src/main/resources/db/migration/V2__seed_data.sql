INSERT INTO departments (name, code, description) VALUES
    ('Bilgi İşlem',       'BI',  'Bilgi işlem ve teknik destek'),
    ('ASKİ',              'ASKI','Su ve kanalizasyon idaresi'),
    ('MARSU',             'MARS','Ulaşım hizmetleri'),
    ('İnsan Kaynakları',  'IK',  'Personel ve özlük işleri'),
    ('Destek Hizmetleri', 'DH',  'Genel destek ve bakım');

INSERT INTO users (username, password_hash, full_name, email, role, department_id) VALUES
    ('admin',    '$2a$12$Z3qvp0QZ.4FK5yCww/U4geyNQHQ9LcNBNRoqdTNFBaw2xZvg3jrfy', 'Sistem Yöneticisi', 'admin@belediye.tr',         'ADMIN',     1),
    ('mehmet.k', '$2a$12$Z3qvp0QZ.4FK5yCww/U4geyNQHQ9LcNBNRoqdTNFBaw2xZvg3jrfy', 'Mehmet Kaya',       'mehmet.kaya@belediye.tr',   'WORKER',    1),
    ('zeynep.a', '$2a$12$Z3qvp0QZ.4FK5yCww/U4geyNQHQ9LcNBNRoqdTNFBaw2xZvg3jrfy', 'Zeynep Arslan',     'zeynep.arslan@belediye.tr', 'WORKER',    1),
    ('can.d',    '$2a$12$Z3qvp0QZ.4FK5yCww/U4geyNQHQ9LcNBNRoqdTNFBaw2xZvg3jrfy', 'Can Demir',         'can.demir@belediye.tr',     'WORKER',    1),
    ('ali.c',    '$2a$12$Z3qvp0QZ.4FK5yCww/U4geyNQHQ9LcNBNRoqdTNFBaw2xZvg3jrfy', 'Ali Çelik',         'ali.celik@belediye.tr',     'REQUESTER', 1),
    ('fatma.d',  '$2a$12$Z3qvp0QZ.4FK5yCww/U4geyNQHQ9LcNBNRoqdTNFBaw2xZvg3jrfy', 'Fatma Doğan',       'fatma.dogan@belediye.tr',   'REQUESTER', 1);

INSERT INTO tickets (title, description, status, priority, requester_id, assigned_user_id, department_id) VALUES
    ('Sunucu disk alanı kritik', 'Disk kullanımı %94 seviyesine ulaştı.', 'IN_PROGRESS', 'URGENT', 5, 2, 1),
    ('VPN bağlantı sorunu',      'Uzaktan çalışanlar bağlanamıyor.',       'WAITING',     'HIGH',   6, 3, 1),
    ('SMTP yapılandırması',      'E-posta sunucu ayarları güncellendi.',   'DONE',        'MEDIUM', 5, 4, 1);

INSERT INTO ticket_history (ticket_id, old_status, new_status, changed_by, note) VALUES
    (1, 'WAITING',    'ASSIGNED',    2, 'Talep alındı.'),
    (1, 'ASSIGNED',   'IN_PROGRESS', 2, 'Çalışma başladı.'),
    (3, 'WAITING',    'DONE',        4, 'Tamamlandı.');

INSERT INTO ticket_comments (ticket_id, user_id, comment) VALUES
    (1, 2, 'Disk temizleme başlatıldı.'),
    (3, 4, 'Sunucu ayarları güncellendi.');

# Belediye İş Takip Sistemi

Kurum içi iş taleplerini merkezi olarak yönetmek için geliştirilmiş, rol tabanlı web uygulaması.

---

## Teknoloji Yığını

| Katman      | Teknoloji                        |
|-------------|----------------------------------|
| Backend     | Java 17 + Quarkus 3.10           |
| Frontend    | React 18 + Vite                  |
| Veritabanı  | PostgreSQL 16                    |
| Auth        | JWT (RSA256, SmallRye)           |
| ORM         | Hibernate ORM + Panache          |
| Migration   | Flyway                           |
| E-posta     | Quarkus Mailer (SMTP)            |
| Raporlama   | Apache POI (Excel) + OpenPDF     |
| Container   | Docker + Docker Compose          |

---

## Proje Yapısı

```
ticket-system/
├── backend/                        # Quarkus Java uygulaması
│   ├── src/main/java/tr/belediye/ticket/
│   │   ├── domain/
│   │   │   ├── entity/             # User, Ticket, Department, Comment, History, Attachment
│   │   │   ├── enums/              # Role, TicketStatus, Priority
│   │   │   └── repository/         # (Panache aktif entity sorgular içeriyor)
│   │   ├── application/
│   │   │   ├── service/            # AuthService, TicketService, UserService
│   │   │   └── dto/                # Request/Response DTO'ları + Mapper
│   │   └── infrastructure/
│   │       ├── resource/           # REST endpoint'leri
│   │       ├── security/           # JwtUtil, CurrentUser
│   │       └── email/              # EmailService
│   └── src/main/resources/
│       ├── application.properties
│       └── db/migration/           # Flyway SQL dosyaları
│
├── frontend/                       # React + Vite uygulaması
│   └── src/
│       ├── api/                    # Axios API istemcisi
│       ├── context/                # AuthContext (JWT state)
│       ├── components/             # Sidebar, ortak bileşenler
│       └── pages/
│           ├── Login.jsx
│           ├── Dashboard.jsx
│           ├── TicketList.jsx
│           ├── TicketDetail.jsx
│           ├── NewTicket.jsx
│           └── Admin/              # Users, Departments, Reports
│
├── docker-compose.yml
├── generate-keys.sh
└── README.md
```

---

## Kurulum ve Çalıştırma

### Ön Gereksinimler

- Java 17+
- Maven 3.9+
- Node.js 20+
- Docker + Docker Compose
- OpenSSL (JWT key üretimi için)

---

### Adım 1 — Repoyu Klonlayın

```bash
git clone https://github.com/sizin-repo/ticket-system.git
cd ticket-system
```

---

### Adım 2 — JWT Anahtarlarını Oluşturun

```bash
chmod +x generate-keys.sh
./generate-keys.sh
```

Bu komut şu dosyaları oluşturur:
- `backend/src/main/resources/META-INF/resources/privateKey.pem`
- `backend/src/main/resources/META-INF/resources/publicKey.pem`

> **Önemli:** `privateKey.pem` dosyasını asla Git'e commit etmeyin.

---

### Adım 3 — Ortam Değişkenlerini Ayarlayın

```bash
cp .env.example .env
```

`.env` dosyasını düzenleyin:

```env
MAIL_HOST=smtp.yandex.com
MAIL_PORT=587
MAIL_USER=noreply@belediyeniz.tr
MAIL_PASSWORD=eposta_sifreniz
```

---

### Seçenek A: Docker ile Çalıştırma (Önerilen)

```bash
docker-compose up --build
```

Uygulamalar ayağa kalktıktan sonra:
- **Frontend:** http://localhost
- **Backend API:** http://localhost:8080
- **PostgreSQL:** localhost:5432

Durdurmak için:
```bash
docker-compose down
```

Veritabanını sıfırlamak için:
```bash
docker-compose down -v   # -v volume'ları da siler
```

---

### Seçenek B: Yerel Geliştirme Ortamı

**Veritabanını başlatın:**
```bash
docker run -d \
  --name ticket-db \
  -e POSTGRES_DB=ticket_db \
  -e POSTGRES_USER=ticket_user \
  -e POSTGRES_PASSWORD=secret \
  -p 5432:5432 \
  postgres:16-alpine
```

**Backend'i başlatın:**
```bash
cd backend
mvn quarkus:dev
# http://localhost:8080 üzerinde açılır
# Quarkus Dev UI: http://localhost:8080/q/dev
```

**Frontend'i başlatın (yeni terminal):**
```bash
cd frontend
npm install
npm run dev
# http://localhost:3000 üzerinde açılır
```

---

## Giriş Bilgileri (Seed Data)

| Kullanıcı Adı | Şifre       | Rol        | Kurum        |
|---------------|-------------|------------|--------------|
| `admin`       | `Admin123!` | Yönetici   | Bilgi İşlem  |
| `mehmet.k`    | `Admin123!` | Personel   | Bilgi İşlem  |
| `zeynep.a`    | `Admin123!` | Personel   | Bilgi İşlem  |
| `can.d`       | `Admin123!` | Personel   | Bilgi İşlem  |
| `ali.c`       | `Admin123!` | Talep Eden | Bilgi İşlem  |
| `fatma.d`     | `Admin123!` | Talep Eden | Bilgi İşlem  |

---

## API Endpoint Referansı

### Auth
```
POST   /api/auth/login                  # Giriş yap
```

### Talepler
```
GET    /api/tickets                     # Tüm talepler (filtre: status, priority, assignedUserId, from, to)
GET    /api/tickets/my                  # Kendi taleplerim
GET    /api/tickets/assigned-to-me      # Bana atanan işler
GET    /api/tickets/{id}                # Talep detayı (yorumlar + geçmiş)
POST   /api/tickets                     # Yeni talep oluştur
PATCH  /api/tickets/{id}/status         # Durum güncelle
POST   /api/tickets/{id}/comments       # Yorum ekle
GET    /api/tickets/dashboard/stats     # Dashboard istatistikleri
```

### Kullanıcılar (Sadece ADMIN)
```
GET    /api/users                       # Tüm kullanıcılar
GET    /api/users/department/{deptId}   # Departman kullanıcıları
GET    /api/users/workers/department/{deptId}  # Departman personeli
POST   /api/users                       # Kullanıcı oluştur
PUT    /api/users/{id}                  # Kullanıcı güncelle
DELETE /api/users/{id}                  # Kullanıcı sil (soft delete)
```

### Departmanlar
```
GET    /api/departments                 # Tüm departmanlar (auth gerektirmez)
POST   /api/departments                 # Departman ekle (ADMIN)
DELETE /api/departments/{id}            # Departman sil (ADMIN)
```

### Raporlar (ADMIN / WORKER)
```
GET    /api/reports/excel               # Excel raporu indir
GET    /api/reports/pdf                 # PDF raporu indir
```

---

## Kullanıcı Rolleri ve Yetkiler

| Özellik                          | REQUESTER | WORKER | ADMIN |
|----------------------------------|-----------|--------|-------|
| Giriş yapma                      | ✓         | ✓      | ✓     |
| Talep oluşturma                  | ✓         | —      | ✓     |
| Kendi taleplerini görme          | ✓         | ✓      | ✓     |
| Tüm talepleri görme              | —         | ✓      | ✓     |
| Durum güncelleme                 | —         | ✓      | ✓     |
| Yorum ekleme                     | ✓         | ✓      | ✓     |
| Dashboard istatistikleri         | —         | ✓      | ✓     |
| Kullanıcı yönetimi               | —         | —      | ✓     |
| Departman yönetimi               | —         | —      | ✓     |
| Excel/PDF rapor                  | —         | ✓      | ✓     |

---

## Ticket Durum Akışı

```
Oluşturuldu → ASSIGNED → IN_PROGRESS → TESTING → DONE
                                   ↘               ↗
                                    → CANCELLED →
```

---

## Üretim Ortamı (Production) İçin Yapılacaklar

1. **Şifreleri değiştirin** — `.env` dosyasındaki tüm şifreleri güvenli değerlerle değiştirin
2. **HTTPS aktifleştirin** — Nginx'e SSL sertifikası ekleyin (Let's Encrypt önerilen)
3. **CORS kısıtlayın** — `application.properties` içindeki `quarkus.http.cors.origins` değerini gerçek domain ile değiştirin
4. **JWT anahtarlarını saklayın** — Private key'i güvenli bir secret manager'da saklayın
5. **Dosya depolama** — Üretimde MinIO veya S3 kullanın (şu an yerel `/tmp`)
6. **Backup** — PostgreSQL için otomatik yedekleme ayarlayın

---

## Geliştirme Notları

### Yeni Departman Eklemek
Admin paneli → Departman Yönetimi → Departman Ekle

### Şifre Hash'i Üretmek (Test için)
```java
// AuthService.hashPassword("yeniSifre123!")
```

### Flyway Migration Eklemek
`backend/src/main/resources/db/migration/` dizinine `V3__aciklama.sql` adında dosya ekleyin.

### Quarkus Dev Mode Avantajları
`mvn quarkus:dev` ile çalışırken:
- Kod değişikliklerinde otomatik reload
- `/q/dev` adresinde görsel panel
- Test endpoint'leri aktif

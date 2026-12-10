# SIGAP — Sistem Informasi & Panduan Siaga Bencana Geologi

> **Dari Data Teknis Kebencanaan, Jadi Langkah Nyata.**

**SIGAP** adalah aplikasi web & PWA (*Progressive Web App*) pendamping kesiapsiagaan bencana geologi untuk masyarakat umum, keluarga, dan relawan. SIGAP menyajikan pantauan kebencanaan geologi dalam bentuk dashboard visual yang ringkas, analisis 4 zona bahaya di titik lokasi pengguna, **Kartu Aksi Personal** yang menyesuaikan komposisi rumah tangga, peta evakuasi interaktif, serta rencana siaga yang tetap dapat diakses secara **offline**.

---

## Fitur Utama

| Halaman | Rute | Ringkasan Fitur |
| :--- | :--- | :--- |
| **Landing Page** | `/` | Pengenalan SIGAP, ringkasan status bahaya terkini, dan akses masuk/daftar atau mode tamu offline. |
| **Dashboard** | `/beranda` | Ringkasan eksekutif 3 baris: 4 KPI Geohazard (*Zona KRB, Alert CAP, Kolom Abu, Tas Siaga*), grafik garis *Telemetri Erupsi*, grafik batang *Aktivitas VEN vs VONA*, grafik area *Profil 4 Zona KRB*, perbandingan *Radius vs Jarak*, tabel *Status Gunung Api*, *Peta Geohazard*, dan *Kode VONA*. |
| **Zona & Aksi** | `/zona-aksi` | Profil 4 zona bahaya geologi di titik pengguna (*Gunung Api KRB, Gerakan Tanah, Gempabumi, Tsunami*) lengkap dengan modal **Detail**, **Kartu Aksi Personal** (*Text-to-Speech* & Siaran WhatsApp RT/RW), pengatur profil rumah tangga, panel **Simulasi Kenaikan Level**, dan daftar **Posko Evakuasi Terdekat**. |
| **Feed CAP** | `/peringatan` | Visualisasi telemetri kolom abu & seismograf, **Kompas Arah Sebaran Abu 8-arah**, daftar peringatan gunung api interaktif (klik baris untuk detail & rekomendasi resmi), serta daftar **Kajian Gempa Bumi**. |
| **Peta Bahaya** | `/peta` | Peta interaktif Leaflet layar penuh dengan radius bahaya gunung api, poligon zona erupsi, overlay peta zonasi, titik gempa, posko evakuasi BPBD, pencarian, filter, dan tampilan daftar yang aksesibel. |
| **Detail Gunung & Gempa** | `/gunung/[slug]`, `/gempa/[id]` | Laporan aktivitas gunung api, **Ringkasan Bahasa Awam** tervalidasi, rekomendasi keselamatan, riwayat status, serta panduan tindakan gempa bumi. |
| **Rencana Siaga (Offline)** | `/rencana` | Checklist **Tas Siaga** dinamis sesuai jumlah anggota keluarga (lansia, anak, disabilitas, hewan peliharaan), rencana titik kumpul, kontak darurat, dan cetak PDF — tersimpan lokal di perangkat (IndexedDB). |
| **Profil & Pengaturan** | `/profil`, `/pengaturan` | Manajemen akun & kata sandi (diakses melalui dropdown avatar di kanan atas), aksesibilitas (*Mode Gelap, Teks Besar, Kontras Tinggi*), pengaturan notifikasi, pratinjau Bot Telegram, dan mode simulasi. |

---

## Arsitektur & Tech Stack

- **Backend**: Laravel 13 (PHP 8.3+), Laravel Pint, PHPUnit 12
- **Database & Cache**: PostgreSQL 16 + PostGIS & Redis 7 (Docker) atau SQLite (lokal)
- **Frontend**: Next.js 15 (App Router, React 19, TypeScript), Tailwind CSS v4
- **Peta & Offline PWA**: Leaflet 1.9, Dexie 4 (IndexedDB), Service Worker (`frontend/public/sw.js`)
- **Kontainerisasi**: Docker & Docker Compose (`postgres`, `redis`, `backend`, `scheduler`, `frontend`)

---

## Struktur Direktori

```text
sigap/
├── app/
│   ├── Console/Commands/        # Perintah sinkronisasi terjadwal
│   ├── Enums/                   # Enum jenis bahaya & level gunung api
│   ├── Http/                    # Controllers, Middleware, Resources
│   ├── Models/                  # Model Eloquent (Volcano, Earthquake, EvacuationPoint, User, dll.)
│   └── Services/                # Layanan domain (RiskActionEngine, AiSummaryService, GeoService, dll.)
├── config/                      # Konfigurasi aplikasi
├── database/                    # Migrations, Seeders, Factories
├── routes/                      # Definisi routing aplikasi
├── tests/                       # Pengujian otomatis (Feature & Unit PHPUnit)
├── docker/                      # Konfigurasi Dockerfile, Nginx, Supervisor
├── docker-compose.yml           # Orkestrasi layanan full-stack
└── frontend/
    ├── public/                  # Service Worker PWA, ikon, aset gambar
    └── src/
        ├── app/                 # Halaman Next.js App Router
        ├── components/          # Komponen UI, grafik dashboard, peta, & panel interaktif
        └── lib/                 # Utilitas geografi, database lokal Dexie, checklist, & tipe data
```

---

## Cara Menjalankan Proyek

### Opsi 1: Docker Compose (Direkomendasikan)

Pastikan **Docker Desktop** sudah berjalan, lalu jalankan dari root proyek:

```bash
docker compose up -d --build
```

Setelah container berjalan, buka aplikasi di:
- **Frontend**: `http://localhost:3000`
- **Backend**: `http://localhost:8000`

### Opsi 2: Menjalankan Secara Lokal

#### 1. Backend (Laravel)
Siapkan file `.env` di root proyek sesuai konfigurasi lokal Anda, lalu jalankan:

```bash
composer install
php artisan key:generate
php artisan migrate --seed
php artisan serve
```

#### 2. Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev
```

Buka `http://localhost:3000` di browser.

---

## Pengujian & Kualitas Kode

```bash
# Menjalankan seluruh test suite PHPUnit
php vendor/bin/phpunit --testdox

# Memformat kode PHP sesuai standar Laravel Pint
php vendor/bin/pint --dirty

# Verifikasi TypeScript & build produksi frontend
cd frontend
npx tsc --noEmit
npm run build
```

---

## Atribusi & Penafian

- Sumber informasi kebencanaan geologi merujuk pada **MAGMA Indonesia — Pusat Vulkanologi dan Mitigasi Bencana Geologi (PVMBG), Badan Geologi Kementerian ESDM**.
- Peta dasar menggunakan **OpenStreetMap contributors**.
- SIGAP berfungsi sebagai pendamping informasi dan kesiapsiagaan masyarakat. Dalam kondisi darurat, **selalu ikuti arahan resmi dari PVMBG, BMKG, BNPB, dan BPBD setempat**.

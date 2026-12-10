# SIGAP — Sistem Informasi & Panduan Siaga Bencana Geologi

> **Dari Data Teknis MAGMA, Jadi Langkah Nyata.**

**SIGAP** adalah aplikasi web & PWA (*Progressive Web App*) pendamping kesiapsiagaan bencana geologi berbasis data resmi **MAGMA Indonesia — PVMBG (Pusat Vulkanologi dan Mitigasi Bencana Geologi, Badan Geologi KESDM)**. SIGAP menerjemahkan data teknis vulkanologi, seismologi, dan geospasial menjadi visualisasi dashboard yang mudah dipahami, analisis 4 zona bahaya di titik lokasi pengguna, **Kartu Aksi Personal** sesuai komposisi rumah tangga, peta evakuasi interaktif, serta rencana siaga yang tetap dapat diakses secara **offline**.

---

## Fitur Utama

| Halaman | Rute | Ringkasan Fitur |
| :--- | :--- | :--- |
| **Landing Page** | `/` | Pengenalan SIGAP, status ringkas bahaya terkini, dan akses masuk/daftar atau mode tamu offline. |
| **Dashboard** | `/beranda` | Ringkasan eksekutif 3 baris: 4 KPI Geohazard (*Zona KRB, Alert CAP, Kolom Abu, Tas Siaga*), grafik garis *Telemetri Erupsi Live*, grafik batang *Aktivitas VEN vs VONA*, area *Profil 4 Zona KRB*, perbandingan *Radius vs Jarak*, tabel *Status Gunung Api*, *Peta Geohazard + WMS PVMBG*, dan *Kode VONA*. |
| **Zona & Aksi** | `/zona-aksi` | Analisis 4 zona bahaya *point-in-polygon* PVMBG (*Gunung Api KRB, Gerakan Tanah, Gempabumi MMI, Tsunami*) dengan modal **Detail** lengkap, **Kartu Aksi Personal** (dilengkapi *Text-to-Speech* & Siaran WhatsApp RT/RW), pengatur profil rumah tangga, panel **Simulasi Kenaikan Level**, dan daftar **Posko Evakuasi Terdekat**. |
| **Feed CAP** | `/peringatan` | Visualisasi telemetri kolom abu & seismograf, **Kompas Arah Sebaran Abu 8-arah (SVG)**, aliran peringatan **CAP v1.2 (VEN & VONA)** interaktif (klik baris untuk detail XML & rekomendasi resmi PVMBG), serta daftar **Kajian Gempa Bumi**. |
| **Peta Bahaya** | `/peta` | Peta interaktif Leaflet layar penuh dengan radius bahaya gunung api, **poligon bahaya CAP VEN**, toggle **Layer WMS GeoServer PVMBG**, titik gempa, posko evakuasi BPBD, pencarian, filter, dan mode daftar aksesibel. |
| **Detail Gunung & Gempa** | `/gunung/[slug]`, `/gempa/[id]` | Laporan teknis resmi PVMBG, **Ringkasan Bahasa Awam** (dilindungi *AI Guardrail* agar tidak memfabrikasi angka/radius), rekomendasi resmi, dan riwayat status. |
| **Rencana Siaga (Offline)** | `/rencana` | Checklist **Tas Siaga** dinamis sesuai jumlah anggota/lansia/anak/disabilitas/hewan peliharaan, rencana titik kumpul, kontak darurat, dan cetak PDF — tersimpan lokal di perangkat via IndexedDB. |
| **Profil & Pengaturan** | `/profil`, `/pengaturan` | Edit akun & kata sandi (diakses via dropdown avatar kanan atas), aksesibilitas (*Mode Gelap, Teks Besar, Kontras Tinggi*), notifikasi Web Push berprivasi *geohash*, pratinjau **Bot Telegram** (`/status`, `/gempa`, `/langganan`), dan panel simulasi demo. |

---

## Integrasi API MAGMA Indonesia (PVMBG)

SIGAP dirancang dengan arsitektur **Backend Proxy + Caching + Scheduled Polling** (`app/Services/MagmaPublicApiService.php` & `app/Services/MagmaAdapterService.php`) agar hemat kuota, cepat, aman dari CORS, dan memiliki *graceful fallback* ke snapshot lokal bila jaringan terputus.

### 1. MAGMA Public API (Aktif Live — Tanpa Token)
Base URL: `https://vsi.esdm.go.id/data`

- **Geospatial Location Awareness**: `GET /api/public/geohazard/my-location?lat={lat}&lng={lng}`  
  Pemetaan *point-in-polygon* wilayah administratif dan 4 zona bahaya geologi (Gunung Api KRB I–III, Gerakan Tanah, Gempabumi MMI, Tsunami) termasuk penanganan `volcano_advisory` sebagai catatan pemodelan sementara.
- **Common Alerting Protocol (CAP) v1.2 XML**:
  - `GET /api/public/cap/feed` — Atom XML feed real-time berisi 50 laporan **VEN** (*Volcano Eruption Notice*) dan **VONA** (*Volcano Observatory Notice for Aviation*) terbaru.
  - `GET /api/public/cap/ven/{uuid}` & `GET /api/public/cap/vona/{noticeNumber}` — Diambil paralel via `Http::pool()` & di-cache 6 jam (immutable) untuk mengekstrak tinggi kolom abu, arah sebaran abu, amplitudo/durasi seismograf, rekomendasi resmi, serta poligon bahaya.
  - `GET /api/public/cap/vona/latest/{smithsonianId}` — VONA terbaru per gunung berdasarkan Smithsonian ID.
- **GeoServer WMS Map Layers**:
  - `GET /api/public/geohazard/map-layer/layers` — Daftar workspace GeoServer yang diizinkan (`pmbgi`, `stakeholder_pvmbg`).
  - `GET /api/public/geohazard/map-layer/wms` — Tile raster WMS v1.1.1 (`tiled=true`) yang langsung terpasang pada Leaflet.

### 2. MAGMA Private API v2 (Siap Integrasi dengan Bearer Token)
Untuk data real-time penuh yang memerlukan kredensial resmi PVMBG (`app_id` & `secret_key` via `POST /api/login/stakeholder`), proyek ini sudah menyiapkan variabel konfigurasi (`MAGMA_API_BASE_URL`, `MAGMA_APP_ID`, `MAGMA_SECRET_KEY`, `MAGMA_API_KEY`) dan jadwal polling `php artisan magma:poll` tiap 5 menit (mematuhi rate limit 60 req/menit & 5.000 req/hari). Endpoint prioritas yang direkomendasikan saat mengajukan akses ke PVMBG:
- Status & master gunung api: `/api/v2/volcano/list`, `/api/v2/volcano/list/status-date`, `/api/v2/volcano/var`
- Gempa bumi & gerakan tanah: `/api/v2/earthquake-tsunami`, `/api/v2/ground-movement`
- Agregasi dashboard & siaran pers: `/api/v2/geohazard-dashboard/gunung-api`, `/rektek`, `/statistics`, `/api/v2/press-release`

---

## Arsitektur & Tech Stack

- **Backend API**: Laravel 13 (PHP 8.3+), Laravel Pint, PHPUnit 12
- **Database & Cache**: PostgreSQL 16 + PostGIS & Redis 7 (Docker) atau SQLite (pengembangan lokal)
- **Frontend**: Next.js 15 (App Router, React 19, TypeScript), Tailwind CSS v4
- **Peta & Offline PWA**: Leaflet 1.9, Dexie 4 (IndexedDB), Service Worker (`frontend/public/sw.js`)
- **Kontainerisasi**: Docker & Docker Compose (`postgres`, `redis`, `backend`, `scheduler`, `frontend`)

---

## Struktur Direktori

```text
sigap/
├── app/
│   ├── Console/Commands/PollMagmaCommand.php     # Artisan command `magma:poll` (tiap 5 menit)
│   ├── Enums/                                    # HazardType, VolcanoLevel
│   ├── Http/Controllers/Api/                     # Hazard, Volcano, Earthquake, ActionCard, MagmaPublic, Auth, Demo, Bot
│   ├── Http/Resources/                           # Eloquent API Resources
│   ├── Models/                                   # Volcano, Earthquake, EvacuationPoint, User, PushSubscription, dll.
│   └── Services/
│       ├── MagmaPublicApiService.php             # Client Geospatial, CAP v1.2 XML, & WMS + analitik
│       ├── MagmaAdapterService.php               # Sinkronisasi snapshot gunung api dari CAP Live / API v2
│       ├── RiskActionEngine.php                  # Mesin aturan deterministik Kartu Aksi Personal
│       ├── AiSummaryService.php                  # Ringkasan bahasa awam dengan guardrail validasi angka
│       └── GeoService.php                        # Perhitungan jarak Haversine & geohash privasi
├── config/magma.php                              # Konfigurasi MAGMA Public/Private API, AI, Telegram, VAPID
├── database/                                     # Migrations, Seeders, Factories
├── routes/api.php                                # Definisi endpoint REST API SIGAP
├── tests/                                        # Feature & Unit tests (PHPUnit)
├── docker/                                       # Konfigurasi Dockerfile, Nginx, Supervisor backend
├── docker-compose.yml                            # Orkestrasi full-stack (PostGIS, Redis, Backend, Scheduler, Frontend)
└── frontend/
    ├── public/                                   # Service Worker (sw.js), ikon PWA, logo mitra
    └── src/
        ├── app/                                  # Halaman Next.js (/beranda, /zona-aksi, /peringatan, /peta, /rencana, dll.)
        ├── components/                           # AppShell, FigmaDashboardCharts, LocationAwarenessPanel, CapTelemetryPanel, MapView, ActionCard
        └── lib/                                  # api.ts, types.ts, db.ts (Dexie), geo.ts, checklist.ts, risk-engine.ts
```

---

## Endpoint REST API Backend SIGAP

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Status kesehatan layanan backend SIGAP |
| `GET` | `/api/hazards?lat=&lng=` | Daftar gunung api, gempa bumi, dan posko evakuasi terurut dari lokasi pengguna |
| `GET` | `/api/volcanoes`, `/api/volcanoes/{slug}` | Daftar & detail gunung api beserta ringkasan bahasa awam |
| `GET` | `/api/earthquakes`, `/api/earthquakes/{id}` | Daftar & detail kajian gempa bumi |
| `GET` | `/api/evacuation-points` | Daftar posko evakuasi BPBD |
| `POST` | `/api/action-card` | Menghasilkan Kartu Aksi Personal berbasis koordinat & profil rumah tangga |
| `GET` | `/api/magma/public/location-awareness?lat=&lng=` | Proxy & normalisasi 4 zona KRB dari MAGMA Public Geospatial API |
| `GET` | `/api/magma/public/cap-feed?limit=30&enrich=12` | Parsing Atom XML + detail CAP v1.2 (VEN/VONA) + agregasi chart & poligon |
| `GET` | `/api/magma/public/cap/{type}/{identifier}` | Detail 1 peringatan CAP (`ven` / `vona`) |
| `GET` | `/api/magma/public/cap/vona/volcano/{smithsonianId}` | VONA terbaru per gunung berdasarkan Smithsonian ID |
| `GET` | `/api/magma/public/map-layers` | Konfigurasi workspace & URL GeoServer WMS PVMBG |
| `GET` | `/api/community/brief?volcano=semeru` | Generator ringkasan situasi siap kirim WhatsApp RT/RW |
| `POST` | `/api/bot/telegram` | Webhook Bot Telegram (`/status`, `/gempa`, `/langganan`) |
| `POST` | `/api/demo/simulate-level`, `/api/demo/reset` | Mode simulasi kenaikan level gunung api (dilindungi header `X-Demo-Token`) |
| `POST/GET/PUT` | `/api/auth/*` | Registrasi, login, profil, ubah kata sandi, dan logout |

---

## Cara Menjalankan Proyek

### Opsi 1: Docker Compose (Direkomendasikan)

Pastikan **Docker Desktop** berjalan, lalu jalankan dari root proyek:

```bash
docker compose up -d --build
```

Layanan akan tersedia di:
- **Frontend (Next.js)**: `http://localhost:3000`
- **Backend API (Laravel)**: `http://localhost:8000/api/health`
- **PostgreSQL + PostGIS**: `localhost:5432`
- **Redis**: `localhost:6379`

### Opsi 2: Pengembangan Lokal (Tanpa Docker)

#### 1. Setup Backend (Laravel)
Buat file `.env` di root proyek dengan konfigurasi minimal berikut (jangan pernah meng-commit `.env` ke repositori publik):

```dotenv
APP_NAME="SIGAP"
APP_ENV=local
APP_DEBUG=true
APP_URL=http://localhost:8000
DB_CONNECTION=sqlite

FRONTEND_URL=http://localhost:3000
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000

# MAGMA Public API (aktif tanpa token)
MAGMA_PUBLIC_API_BASE_URL=https://vsi.esdm.go.id/data
MAGMA_PUBLIC_API_ENABLED=true
MAGMA_WMS_DEFAULT_LAYER=stakeholder_pvmbg:Jabar_Zonasi
MAGMA_API_TIMEOUT=10

# MAGMA Private API v2 (isi setelah mendapatkan kredensial resmi PVMBG)
MAGMA_API_BASE_URL=
MAGMA_APP_ID=
MAGMA_SECRET_KEY=
MAGMA_API_KEY=

DEMO_SIMULATION_TOKEN=tangguh-bumi-demo-2026
```

Lalu jalankan instalasi dan server backend:

```bash
composer install
php artisan key:generate
php artisan migrate --seed
php artisan magma:poll
php artisan serve
```

#### 2. Setup Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev
```

Buka `http://localhost:3000` di browser.

---

## Pengujian & Kualitas Kode

```bash
# Menjalankan seluruh test suite PHPUnit (Feature & Unit)
php vendor/bin/phpunit --testdox

# Memformat kode PHP sesuai standar Laravel Pint
php vendor/bin/pint --dirty

# Verifikasi TypeScript & production build frontend
cd frontend
npx tsc --noEmit
npm run build
```

---

## Atribusi & Penafian Data

- Data kebencanaan geologi bersumber dari **MAGMA Indonesia — Pusat Vulkanologi dan Mitigasi Bencana Geologi (PVMBG), Badan Geologi Kementerian ESDM**.
- Peta dasar menggunakan **OpenStreetMap contributors** dan overlay zonasi dari **GeoServer WMS PVMBG**.
- SIGAP berfungsi sebagai pendamping informasi dan kesiapsiagaan masyarakat. Dalam kondisi darurat, **selalu ikuti arahan resmi dari PVMBG, BMKG, BNPB, dan BPBD setempat**.

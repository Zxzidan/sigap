<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>SIGAP API Gateway</title>
    <style>
        body { font-family: system-ui, -apple-system, sans-serif; background: #F7F8FA; color: #14202B; margin: 0; padding: 32px 20px; line-height: 1.6; }
        .wrap { max-width: 720px; margin: 40px auto; background: #FFFFFF; border: 1px solid #DCE2E8; border-radius: 16px; padding: 32px; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
        .badge { display: inline-block; background: #E6F3F2; color: #1F5F5B; font-weight: 700; font-size: 12px; padding: 4px 12px; border-radius: 999px; }
        h1 { margin: 12px 0 8px; font-size: 28px; letter-spacing: -0.02em; }
        p { color: #5A6B7B; margin: 0 0 20px; }
        .cta { display: inline-block; background: #1F5F5B; color: #FFFFFF; text-decoration: none; font-weight: 700; padding: 12px 22px; border-radius: 12px; }
        .cta:hover { background: #174946; }
        .list { margin-top: 28px; border-top: 1px solid #DCE2E8; padding-top: 20px; }
        .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #EFF3F6; font-size: 14px; }
        code { background: #EFF3F6; padding: 2px 8px; border-radius: 6px; font-weight: 600; color: #14202B; }
    </style>
</head>
<body>
    <div class="wrap">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
            <img src="/sigap-emblem.png" alt="Logo SIGAP" width="44" height="44" style="object-fit:contain;">
            <span class="badge">Laravel 13 Backend API</span>
        </div>
        <h1>SIGAP API</h1>
        <p>Server API aktif untuk lapisan aksi personal berbasis data resmi MAGMA Indonesia PVMBG. Untuk membuka tampilan website utama, kunjungi aplikasi frontend di bawah ini.</p>
        <a class="cta" href="{{ config('magma.frontend_url', 'http://localhost:3000') }}">Buka Website SIGAP &rarr;</a>

        <div class="list">
            <div class="row"><span>Health Check</span><a href="/api/health"><code>GET /api/health</code></a></div>
            <div class="row"><span>Daftar Bahaya Terdekat</span><a href="/api/hazards?lat=-8.1794&lng=113.0631"><code>GET /api/hazards</code></a></div>
            <div class="row"><span>Status Gunung Api</span><a href="/api/volcanoes"><code>GET /api/volcanoes</code></a></div>
            <div class="row"><span>Gempa Bumi Terkini</span><a href="/api/earthquakes"><code>GET /api/earthquakes</code></a></div>
            <div class="row"><span>Titik Evakuasi BPBD</span><a href="/api/evacuation-points"><code>GET /api/evacuation-points</code></a></div>
            <div class="row"><span>Ringkasan Komunitas WA</span><a href="/api/community/brief?volcano=semeru"><code>GET /api/community/brief</code></a></div>
        </div>
    </div>
</body>
</html>

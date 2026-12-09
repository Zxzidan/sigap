#!/usr/bin/env bash
set -euo pipefail

cd /var/www/html

# Wait for PostgreSQL when DB_CONNECTION=pgsql
if [ "${DB_CONNECTION:-pgsql}" = "pgsql" ]; then
  echo "[Tangguh Bumi Backend] Waiting for PostgreSQL at ${DB_HOST:-postgres}:${DB_PORT:-5432}..."
  until php -r "new PDO('pgsql:host=' . getenv('DB_HOST') . ';port=' . getenv('DB_PORT') . ';dbname=' . getenv('DB_DATABASE'), getenv('DB_USERNAME'), getenv('DB_PASSWORD'));" 2>/dev/null; do
    sleep 2
  done
  echo "[Tangguh Bumi Backend] PostgreSQL is ready."
fi

# Ensure storage permissions
chown -R www-data:www-data storage bootstrap/cache

if [ "${APP_ROLE:-api}" = "scheduler" ]; then
  echo "[Tangguh Bumi Scheduler] Starting MAGMA poller scheduler..."
  exec php artisan schedule:work --no-interaction
fi

# Run migrations and idempotent seed for initial geohazard data
php artisan package:discover --ansi --no-interaction
php artisan migrate --force --no-interaction
php artisan db:seed --force --no-interaction
php artisan config:cache --no-interaction
php artisan route:cache --no-interaction

echo "[Tangguh Bumi Backend] Starting Nginx + PHP-FPM on port 8000..."
exec /usr/bin/supervisord -c /etc/supervisor/conf.d/supervisord.conf

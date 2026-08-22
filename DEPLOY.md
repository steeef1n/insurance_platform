# Деплой на production (217.145.227.172)

Деплой выполняется **только по явной команде**.
Сервер: `ssh -i ~/.ssh/hermes_vps_ed25519 root@217.145.227.172` (Debian 12, docker + nginx).
Старый сервер 185.69.123.211 удалён вместе с данными — локальные копии и GitHub являются источниками.

## Раскладка на сервере

- Бэкенд: `/root/InsurancePlatformPy`, `docker compose up -d --build` (app :8000, database, redis, minio :9000/:9001; alembic прогоняет миграции при старте).
- Фронтенд: `/var/www/insurance-frontend` (раздаёт nginx).
- Nginx: `/etc/nginx/sites-available/insurance` — сайт + `files.*` → minio.
- Сайт: https://217-145-227-172.sslip.io, файлы: https://files.217-145-227-172.sslip.io.
- Сертификаты: certbot (--nginx), автообновление через systemd timer.
- Корневой реферальный код в БД: `settings` id=1, `root_referral_code=ROOT2026` (после смены — `DEL settings:platform` в redis).

## Деплой фронтенда

Сборка локально (на сервере 1 CPU / 2GB — не собирать там):

```bash
git checkout prod-legacy   # рабочий дизайн прода; main — портфолио-дизайн
npm ci && npx vite build
tar -czf /tmp/dist.tgz -C dist .
scp -i ~/.ssh/hermes_vps_ed25519 /tmp/dist.tgz root@217.145.227.172:/tmp/
ssh -i ~/.ssh/hermes_vps_ed25519 root@217.145.227.172 '
  tar -czf /root/backups/insurance-frontend-$(date +%Y%m%d-%H%M%S).tgz -C /var/www insurance-frontend &&
  rm -rf /var/www/insurance-frontend/* && tar -xzf /tmp/dist.tgz -C /var/www/insurance-frontend
'
```

После деплоя пользователям может понадобиться Ctrl+Shift+R (service-worker).

## Деплой бэкенда

```bash
cd ~/InsurancePlatformPy   # локальная актуальная копия
# .env для сервера: DB_HOST=database, REDIS_HOST=redis, домены 217-145-227-172.sslip.io
ssh -i ~/.ssh/hermes_vps_ed25519 root@217.145.227.172 \
  'cd /root/InsurancePlatformPy && docker compose up -d --build'
```

Контрактные тесты фронта читают бэкенд через env `INSURANCE_BACKEND_ROOT`
(локально — `~/InsurancePlatformPy`).

## Локальный стек

`./scripts/run-local.sh` — postgres :5432 + redis :6379 + backend :8000 + frontend :3000.
Dev-режим SMS: `DEBUG_OTP_ENABLED=true` — код показывается в UI.

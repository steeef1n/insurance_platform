# Деплой на production VPS (185.69.123.211)

Деплой выполняется **только по явной команде**. Сервер: `ssh -i ~/.ssh/hermes_vps_ed25519 root@185.69.123.211`.

## Фронтенд

Текущий процесс — сборка на самом сервере:

```bash
# 1. Залить изменённые исходники на VPS
scp -i ~/.ssh/hermes_vps_ed25519 -r src index.html public root@185.69.123.211:/root/InsurancePlatformFrontend/

# 2. На сервере: сборка → бэкап → публикация
ssh -i ~/.ssh/hermes_vps_ed25519 root@185.69.123.211 '
  cd /root/InsurancePlatformFrontend && ./node_modules/.bin/vite build &&
  tar -czf /root/backups/insurance-frontend-$(date +%Y%m%d-%H%M%S).tgz -C /var/www insurance-frontend &&
  cp -r dist/* /var/www/insurance-frontend/
'
```

- Сайт: https://185-69-123-211.sslip.io (nginx → /var/www/insurance-frontend).
- На сайте есть service-worker — пользователям нужен Ctrl+Shift+R после деплоя.
- Контрактные тесты фронта читают бэкенд через env `INSURANCE_BACKEND_ROOT` (на сервере — `/root/InsurancePlatformPy`).

## Бэкенд (когда потребуется)

В `app/api/routers/referrals.py` изменено отображаемое имя корневого реферера:
«Первый Страховой Клуб» → «Страховой Клуб». При деплое бэкенда перенести правку
в `/root/InsurancePlatformPy` на сервере, затем:

```bash
ssh -i ~/.ssh/hermes_vps_ed25519 root@185.69.123.211 '
  cd /root/InsurancePlatformPy && docker compose restart backend &&
  docker compose exec redis redis-cli -a "$REDIS_PASSWORD" --no-auth-warning DEL settings:platform
'
```

(сброс `settings:platform` в Redis обязателен — настройки кешируются).

## Локальный стек

`./scripts/run-local.sh` — postgres :5432 + redis :6379 + backend :8000 + frontend :3000.
Dev-режим SMS: `DEBUG_OTP_ENABLED=true` в `InsurancePlatformPy/.env` — код показывается в UI.

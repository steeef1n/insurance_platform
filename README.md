# Страховой Клуб — frontend

React + TypeScript + Vite + Tailwind. Работает с бэкендом `InsurancePlatformPy` (FastAPI)
через Vite-прокси `/api → http://127.0.0.1:8000`.

## Локальный запуск (full-stack одной командой)

```bash
./scripts/run-local.sh   # postgres :5432 + redis :6379 + backend :8000 + frontend :3000
```

Первый раз инфраструктуру нужно подготовить (embedded postgres + сборка redis) —
см. «Холодный старт» ниже. Фронтенд отдельно:

```bash
npm install
npm run dev      # http://127.0.0.1:3000
```

## Флоу

1. **Регистрация/вход** — телефон + код из SMS + пароль. В dev-режиме
   (`DEBUG_OTP_ENABLED=true` в `.env` бэкенда) код не уходит в SMS, а показывается
   прямо в модалке: «Dev-режим: код …».
2. **Лендинг** — hero, интерактивные уровни сети, калькулятор бонусов, продукты, партнёры.
3. **Кабинет** — Главная (баланс, реферальная ссылка, начисления, быстрые действия),
   Структура, Заявки (создание только через быстрые действия на Главной), Бонусы, Чаты,
   Сертификаты, Профиль.

## Проверки

```bash
npm test         # node --test; контрактные тесты читают бэкенд из INSURANCE_BACKEND_ROOT
npm run lint
npm run build
```

## Холодный старт инфраструктуры (без docker)

```bash
# postgres 16 (embedded-бинарники) — уже разложены в ~/local-infra/pg
~/local-infra/pg/bin/pg_ctl -D ~/local-infra/pgdata -l ~/local-infra/pg.log -o "-p 5432 -k /tmp" start

# redis 7.4 — собран в ~/local-infra/redis-7.4.2
~/local-infra/redis-7.4.2/src/redis-server --port 6379 --requirepass <REDIS_PASSWORD из .env бэкенда>

# backend (python 3.13, venv в InsurancePlatformPy/.venv)
cd ~/InsurancePlatformPy && PYTHONPATH= .venv/bin/alembic upgrade head
PYTHONPATH= .venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
```

## Деплой

См. [DEPLOY.md](DEPLOY.md). Деплой только по явной команде.

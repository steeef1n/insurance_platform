# Local chat E2E evidence — 2026-07-19

Scope: real React UI at `http://127.0.0.1:3000` through the Vite `/api` proxy to the local FastAPI service at `http://127.0.0.1:8000`. No access tokens, OTPs, passwords, or unredacted credentials are recorded here.

## Build and regression checks

| Check | Result | Evidence |
|---|---|---|
| TypeScript | PASS | `npx tsc -b --pretty false` exited 0 |
| Client message ID regression test | PASS | 3/3 Node tests: native `randomUUID`, `getRandomValues` fallback, legacy collision-resistant fallback |
| Production build | PASS | Vite transformed 1,735 modules and generated `dist/` |
| PWA assets | PASS | `manifest.webmanifest` (standalone/ru/theme-color), icons 192+512, production-only service worker; Node tests 2/2; preview browser `swActive=true`, manifest/icons HTTP 200 |
| Backend tests | PASS | `189 passed, 1 skipped` after creating/migrating the isolated `insurance_platform_test` database and overriding local `.env` values with test defaults |
| ESLint | PASS | `npm run lint` exited 0 after deferring effect-driven loads/resets and separating the auth hook from the provider component |

## Real browser flow

- Registration through the visible modal: **PASS**. A fresh user was created through request-code → dev OTP → consent → register and automatically entered the cabinet. The account phone is redacted as `+799****6599`.
- Application creation through the visible cabinet UI: **PASS**. Two applications were created:
  - KASKO application `812e6cd7-640f-49e6-be02-f1331d092d67` → chat `ce7a588e-f459-4fd1-a13d-0660621d6ae2`
  - OSAGO application `eee36053-165e-41de-bb97-9f302c9f79bc` → chat `16ae8837-c73c-478d-ba6f-72151b5cd22e`
  - Distinct chat IDs: **PASS** (2 applications → 2 unique chats).

## Browser request evidence with `crypto.randomUUID` unavailable

The browser was forced to report `typeof crypto.randomUUID === "undefined"`; `crypto.getRandomValues` remained available.

### User send from the KASKO application UI

- Visible input text: `LOCAL-KASKO-362130`
- Request URL: `/api/v1/chats/ce7a588e-f459-4fd1-a13d-0660621d6ae2/messages/`
- Method: `POST`
- Request body: `{"body":"LOCAL-KASKO-362130","client_msg_id":"7c82cca1-7c5c-4f67-9418-c05fab0b94c2"}`
- Status: `201`
- Response message ID: `8545fccb-5040-476b-b1f7-0f9d50b19060`
- Response role: `user`
- Visible after send: **PASS**
- Present after full page reload: **PASS**

### Manager reply from the manager UI

- Visible input text: `MANAGER-OSAGO-289739`
- Request URL: `/api/v1/chats/16ae8837-c73c-478d-ba6f-72151b5cd22e/messages/`
- Method: `POST`
- Request body: `{"body":"MANAGER-OSAGO-289739","client_msg_id":"aa4ddc47-1793-4d4d-b6c3-476141a92600"}`
- Status: `201`
- Response message ID: `e28d8cf5-81b2-45ee-a955-09e79cbeb7e2`
- Response role: `support`
- Visible in manager UI after send: **PASS**

## Polling, deletion, errors, and isolation

- User polling: **PASS**. While the OSAGO chat remained open, support posted `POLL-REPLY-657489`. It was absent immediately after the API response and appeared after the 8-second UI poll.
- User deletion of own message: **PASS**. Visible delete emitted `DELETE /api/v1/chats/16ae8837-c73c-478d-ba6f-72151b5cd22e/messages/db21c1de-8bb0-4315-8dfe-40cf56a7854b/` → `204`; a fresh history read confirmed the message was absent.
- User deletion of a support message: **PASS (denied as required by backend rule)**. Direct attempt returned `403 {"detail":"cannot delete others' messages"}`; the user UI exposes no delete button for support messages.
- Two-application isolation: **PASS**. KASKO history contained `LOCAL-KASKO-362130` and none of the OSAGO user/support/poll messages. OSAGO history contained its own messages and not the KASKO message. The manager UI showed the same separation.
- Visible send error: **PASS**. A controlled `422` response displayed `Диагностическая ошибка отправки`, restored the unsent input, and did not add a fake message to history.
- Visible load error/retry: **PASS**. A controlled `503` polling response displayed `Диагностическая ошибка загрузки`; `Повторить` reloaded successfully and cleared the load error.
- Template selection with unsent text: **PASS**. Selecting `Хочу оформить ОСАГО` changed `UNSENT-DIAGNOSTIC` to `UNSENT-DIAGNOSTIC Хочу оформить ОСАГО` rather than overwriting the draft.
- Visible composer: **PASS**. `ChatView` now renders above the cabinet bottom navigation (`z-50`); `browser_type` and `browser_click` sent `VISIBLE-COMPOSER-PASS` from the actually visible textbox/button.
- Dual registration consents: **PASS local**. The submit remained disabled with only one consent and enabled after both separate consents; the backend response stored distinct non-null `personal_data_consent_at` and `bonus_program_consent_at` timestamps.
- Service CTA → application chat: **PASS local**. Creating an application from `Услуги` immediately opened its own returned `application.chat_id`, not the generic main chat.
- Manager application context: **PASS local**. Chat rows now show product, application status, and the first eight application-ID characters, so two applications for one user are distinguishable.
- Manager assignment: **PASS local**. “Взять в работу” persisted `assigned_manager_id`, created an immutable audit entry, and added `Ответственный менеджер изменён: E2E Support` to chat history.
- Manager status control: **PASS local**. The selected application changed from `new` to `in_progress`; the list row, selector and system-message history updated.
- Paste from clipboard: **implemented** in both user `ChatView` and manager composer; image clipboard items reuse the same validated upload/file-message path (extension/MIME + 20MB checks).
- System message style: **implemented** — `role=system` renders as a centered pill with timestamp in user and manager chats.
- WebOTP: `autoComplete="one-time-code"` added to the OTP input.
- Product copy: the sixth product is consistently labeled `Юридические лица` across user and manager contexts.
- Editable profile: **PASS local**. Browser opened the new `Профиль` section, changed first/last/patronymic/email, observed `PATCH /api/v1/me/` 200 and success feedback; a subsequent authenticated GET returned the persisted values. Phone remains read-only until the separate dual-SMS workflow is implemented.
- Referral owner preview: **PASS local**. Registration checked an invalid code (`404` + visible error) and the active root code (`200` + `Вас приглашает: Первый Страховой Клуб`). The public response exposes only a privacy-safe display name.
- Certificate request: **PASS local**. Seeded test balance and active partners were loaded from APIs; browser created an Ozon 500-bonus request (`POST /certificates/` 201), rendered it as `Новая`, reloaded it (`GET` 200), and verified the bonus-chat system message via chat/history 200/200. Backend regression also proves completed-file download is owner-only (200 vs 403).
- Product detail/CTA: **PASS local**. Landing exposes all six product routes. Guest ОСАГО detail showed documents, manual timelines/cost, bonuses, three FAQ entries and a login-gated CTA. After local auth the same CTA created the application (201), opened its linked chat (history 200), and rendered `Заявка на ОСАГО создана`.
- Manager mobile layout: **PASS local at 320px**. A same-origin iframe provided an actual 320px CSS viewport: document scroll width remained 320px, the chat drawer closed after selection, composer remained usable at 148px, and primary controls measured 44×44px with no horizontal overflow.
- Manager search/filters: **PASS local for implemented list scope**. In the same 320px viewport, an impossible query reduced 19 visible chats to 0 with an explicit empty state; clearing restored all 19. Search and four filter controls measured 44px. Persisted unread badges are implemented; message-body/server search remains unimplemented.
- Phone change: **PASS local browser/network**. Authenticated request sent OTPs to old/new numbers (202); confirm before old verification returned 409; old verification returned 200; new-number confirm returned 200; a subsequent authenticated `GET /me/` returned the persisted new number. Debug OTP lookup is authenticated and hard-disabled in production.
- Manager OTP login: **PASS local browser/network**. A phone-bound manager submitted credentials, requested a code (202), used the non-production credential-checked debug helper (200), then exchanged the one-time code for a support access token (200) and reached the workspace. Backend regression rejects replay and bad-password code requests.
- Persisted unread/read state: **PASS local browser/network**. A support message changed the user's chat counter 0→1; opening the real cabinet chat called mark-read (200), persisted the counter back to 0 and removed the badge. A user message independently changed the manager-specific counter 0→1; manager polling rendered the badge and `Новые сообщения: 1` toast, then opening the row called manager mark-read (200) and persisted 0. A second manager's read state remains isolated by backend regression.
- Day grouping: **PASS local browser** in the real `CabinetChat`, application `ChatView` and manager workspace; visible separators are generated from persisted message timestamps.
- Chat authorization hardening: **PASS backend**. Managers without `chats` are rejected across list/history/send/files/templates and WS; non-access JWT types and blocked WS users are rejected.
- Durable application handover regression: **PASS**. A repository integration test creates two applications, performs user/manager sends, checks context/isolation/reload, and verifies own/foreign deletion semantics.

## Two-way attachment evidence

- User selected `browser-evidence.pdf` through the visible application-chat file input.
  - `POST /api/v1/files/` → `201`, file ID `6681436c-4326-4846-b0bf-99dc9a426997`.
  - `POST /api/v1/chats/2e555ba3-d087-4130-a3a3-3adc550ca565/messages/files/` → `201`, message ID `fa287026-93be-4611-b9af-b5b9a8806428`.
- Manager opened the same application row and saw the user PDF: **PASS**.
- Manager uploaded `manager-reply.pdf` through the visible manager composer.
  - `POST /api/v1/files/` → `201`, file ID `e61bc76a-5ad8-46c0-a1b0-abfa840dc439`.
  - `POST /api/v1/chats/2e555ba3-d087-4130-a3a3-3adc550ca565/messages/files/` → `201`, message ID `7c590234-7b78-49e7-a3d7-400618934878`.
- User reopened the application chat and saw both PDFs in chronological history: **PASS**.
- Authenticated download: `GET /api/v1/files/e61bc76a-5ad8-46c0-a1b0-abfa840dc439/` included the bearer header and returned `200`; browser download activation was observed once.

## Screenshots

- User KASKO application chat: [`local-user-kasko-chat.png`](./evidence/local-user-kasko-chat.png)
- Manager view of the isolated KASKO chat: [`local-manager-kasko-chat.png`](./evidence/local-manager-kasko-chat.png)
- User OSAGO chat with two-way files and visible composer: [`local-user-osago-files.png`](./evidence/local-user-osago-files.png)
- Manager OSAGO chat with application context, files, and composer: [`local-manager-osago-files.png`](./evidence/local-manager-osago-files.png)
- Manager assignment/status/audit-system-message evidence: [`local-manager-assignment-status.png`](./evidence/local-manager-assignment-status.png)

## Known gap observed during this run

The chat/application acceptance slice is green locally, but this does not make the full DOCX compliant. The separate compliance matrix still records missing admin UI, user profile, certificate UI, PWA, unread-state features, mobile manager layout, legal-text versioning, and production HTTPS/security verification.

# FLOWS_ADMIN_DASHBOARD.md

Platform: **Admin dashboard** (staff web app). Repo: this repository, branch `development`.
Method: code read only. Nothing was run, no API was called, no database was touched. Secrets, hosts and IDs are replaced with placeholders.

Tags: **[Verified]** = read in this repo's code. **[Inferred]** = reasonable guess from code. **[Unknown]** = could not determine. A line with a `docs/...` path quotes a back-end ↔ front-end contract kept in this repo. That contract shows what the back-end promised. It does not prove what the back-end does.

---

## 0. Corrections to the briefing (section 2)

| # | Briefing says | This codebase shows | Evidence |
|---|---|---|---|
| C1 | API groups: `admin`, `doctor`, `client`, `application`, `doctor-mobile`, `market` | The dashboard calls the **`admin`** group (`<API_HOST>/api/admin`) for almost everything. It also calls **`/api/statistics/*`**, which is not on the briefing's list: `GET /api/statistics/aggregates`, `/api/statistics/reservations/monthly`, `/api/statistics/reservations/weekly`. Plus `/broadcasting/auth` (Reverb). It never calls `doctor`, `client`, `application`, `doctor-mobile` or `market`. | [Verified] `src/framework/utils/request.ts` (`baseURL: NEXT_PUBLIC_API_ENDPOINT`), `.env.local` (key names only), `src/app/api/statistics/*/route.ts`, `src/lib/support-tickets/realtime.ts` |
| C2 | "Existing analytics: … aggregate reservation counts and revenue by month/week …" | The back-end already sends much more. `GET /admin/reservations?include_statistics=true` returns `by_cancellation_reason`, `cancellation_by_city`, `conversion_by_city`, `revenue_by_city`, `gross/collected/pending_revenue`, `collection_rate`, `package_conversion_rate`, `package_completion_rate`, `unassigned_count`, `same_day_unassigned_count`, `unscheduled_sessions_count`. `GET /admin/clients?include_statistics=true` returns new/returning/inactive patients, LTV buckets, repeat rate, and profile completeness. `GET /admin/customer-supports` returns `by_failure_reason`, `follow_up_aging`, `first_response_time_avg_minutes`, `by_agent`. `GET /admin/doctors?include_statistics=true` returns `by_doctor` (scheduled, completed, cancelled, `cancellation_rate`, rating) and `by_city`. | [Verified] contract `docs/FRONTEND_DASHBOARD_HANDOFF.md` §1–§4; rendered in `src/app/shared/reservations/reservation-statistics.tsx` (keys listed in §D) |
| C3 | Known gaps: "no cancellation-driver analysis", "no payment reconciliation view" | **Partly wrong.** Cancellation by reason and by city exists at the reservation level, and so does collection rate. Missing pieces: reasons on **session** cancellations, reasons for **system** cancellations other than `payment_timeout`, and per-provider (Telr/Tamara/Tabby) reconciliation. | [Verified] `src/config/dashboard-enums.ts` `RESERVATION_STATUS_REASONS`; `reservations-form.tsx` `dateStatusOptions` (no reason field) |
| C4 | Status enum 1–8 | Matches, but the dashboard's copies are incomplete. The statistics filter offers statuses 1–7 only (no `PendingPayment 8`). `RESERVATION_STATUS` in `dashboard-enums.ts` has no `Draft 7`. | [Verified] `src/app/shared/statistics/dashboard/filters.tsx` `reservationStatusOptions`; `src/config/dashboard-enums.ts` |
| C5 | `source_campaign` is one concept | There are **two different vocabularies.** Reservation, lead and statistics screens use a **fixed enum** (`google`, `instagram`, `facebook`, `tiktok`, `snapchat`, `telegram`, `twitter`, `youtube`, `whatsapp`, `call`, `website`, `mobile_application`, `referral`, `center`, `other`). The **Campaigns** module stores a **free-text** normalized key (example: `ramadan 2026`). A campaign key can never be chosen in the reservation or lead forms, so campaigns cannot attribute anything today. The campaigns contract explicitly says not to build attribution. | [Verified] `src/app/shared/source-campaign-options.ts`; `campaigns-dashboard-api.md` ("Do not build campaign analytics, lead or reservation attribution …"); `src/app/shared/campaigns/campaign-form.tsx` |
| C6 | Doctor capacity view is a gap | Confirmed, and the back-end has stated it will **never** send `available_capacity`, `utilization_rate`, `capacity_gap`, `demand_vs_capacity_by_city`, `revenue_per_doctor`, `late_arrival_rate`. | [Verified] `docs/FRONTEND_DASHBOARD_HANDOFF.md` "Keys Backend will NEVER send" |
| C7 | `abandoned_reminder_sent_at`, `client_last_activity_at` exist on `Reservation` | The dashboard **never reads or shows** either field. It also never shows `abandoned_coupon_id`. | [Verified] repo-wide grep: no match in `src/` |

---

## A. Platform overview

| Item | Value | Tag / evidence |
|---|---|---|
| Stack | Next.js 14.2 (App Router), React 18, TypeScript, TanStack Query 5, axios, react-hook-form + zod, rizzui/Tailwind, recharts, i18next (ar/en). Built on the "Isomorphic" admin template, with many unused template pages left in. | [Verified] `package.json` |
| Users | Internal staff: operations, call-center agents (inbound/outbound/SEO), marketing, finance/invoicing, doctor managers, admins. No patients or doctors. | [Verified] menu `src/layouts/hydrogen/menu-items.tsx` |
| Auth | Email + password. `POST /api/admin/login` returns a Sanctum token, the user, and `permissions[]`. The token goes into the `auth_token` cookie (js-cookie). Permissions go into `localStorage.permissions` and React context. A next-auth Credentials session (JWT) keeps id/email/name/token/roles. Every call sends `Authorization: Bearer <token>` plus `language`/`Accept-Language`. Logout calls `POST /logout` and revokes the web-push token. | [Verified] `src/framework/auth.ts` `useLogin`, `src/app/api/auth/[...nextauth]/auth-options.ts`, `src/framework/utils/request.ts` |
| Route guard | `src/middleware.ts` only checks that the `auth_token` cookie exists. Each page checks permissions on the client (Spatie permission names, e.g. `reservations`, `reservations_edit`, `dashboard.total_revenue`). The matcher **excludes `/api/*`**, so Next.js API routes are not guarded (see F1). | [Verified] |
| No OTP / Nafath / guest | Staff login has no OTP, Nafath or guest mode. The `auth/otp-*` and `forgot-password-*` pages are template leftovers. | [Verified] route list; [Inferred] unused |
| Back-end base URLs | `NEXT_PUBLIC_API_ENDPOINT` = `<API_HOST>/api/admin` (axios client). `NEXT_PUBLIC_API_BASE_URL` = `<API_HOST>` (used by the Next server-side proxies in `src/app/api/*`). | [Verified] |
| Next.js server routes (BFF) | `GET /api/statistics/aggregates` forwards the user's token. `GET /api/statistics/reservations/{monthly,weekly}`, `GET /api/doctors/list` and `GET /api/clients/list` use a **static server token** (see F1). Also `/api/contracts`, `/api/generate-invoice` (puppeteer PDF) and `/api/uploadthing`. | [Verified] `src/app/api/**` |
| Realtime | Support tickets use a Pusher-protocol socket (Reverb) with `/broadcasting/auth`. Dashboard notifications, WhatsApp inbox and ticket lists poll (10 s–60 s). | [Verified] `src/lib/support-tickets/realtime.ts`, `src/framework/support-tickets.ts`, `src/framework/dashboard-notifications.ts` |
| Web push (staff) | Firebase Cloud Messaging (web) only. `POST/DELETE /admin/push-tokens` with `platform: web`. No Firebase Analytics. | [Verified] `src/lib/firebase/*` |
| Third-party analytics | **None.** No GA/gtag, GTM, Meta pixel, Mixpanel, Sentry, etc. Two pages embed **Looker Studio** reports in an iframe (`/looker-studio-report`, `/looker-studio-mobile-app`). Their data source is outside this repo. | [Verified] grep; `src/app/[locale]/(hydrogen)/looker-studio-*/page.tsx`; data source [Unknown] |
| Exports | Exports are generated by the back-end: `GET /admin/{resource}?export=1&<current URL filters>` returns `.xlsx`. Some modules have dedicated exports (doctor-target reports blob, ZATCA export, user/doctor activity `?export=true`). | [Verified] `src/app/shared/export-button.tsx` |
| Deployment / release | No CI config in repo. Scripts: `next build` / `next start`. Comments mention nginx reverse proxy. Husky + lint-staged pre-commit. | [Verified] `package.json`; hosting [Unknown] |
| Tests | Vitest, a few unit tests (e.g. `kanban-status-columns.test.ts`, `suport-form.schema.test.ts`). | [Verified] |

---

## B. Screen / route inventory

All routes are under `/[locale]/(hydrogen)/…`, with locale `ar` or `en`. "Perm" is the menu permission. Pages also check finer permissions inside. Endpoints are relative to `/api/admin` unless written otherwise.

### B1. Home Healers screens in use (in the sidebar)

| Route | Purpose | Main API calls | Perm |
|---|---|---|---|
| `/` and `/statistics` | Statistics dashboard. Tabs: Market, Finance, Operations, Calendar. Default range is the last 10 days. | `GET /api/statistics/aggregates` (via Next proxy; filters `date_from,date_to,doctor_id,client_id,center_id,reservation_statuses[],customer_support_types[],source_campaigns[]`), `GET /reservations-calendar`, `GET /settings` + `PUT /settings/{id}` (rate colours), `GET /api/doctors/list` | `dashboard` + one `dashboard.*` permission per widget |
| `/app-analytics` | Mobile installs, DAU/WAU/MAU, devices, outdated installs | `GET /analytics/overview`, `/analytics/installations`, `/analytics/devices`, `/analytics/active-users` | `app_analytics` |
| `/attachments?section_id=1..12`, `/faqs`, `/blogs`, `/client-review` | Website CMS sections | `GET /pages/…`, `/sections/…`, `PUT /posts/{id}`, `/faqs`, `/news`, `/client-reviews` | `attachments`, `faqs`, `blogs`, `clients` |
| `/highlights`, `/highlights/create`, `/highlights/[id]/edit` | App "stories" | `/highlights` CRUD, elements, `toggle-active`, `/highlights/settings` | `highlights` |
| `/onboarding-screens` (+create/edit) | App onboarding slides | `/onboarding-screens` CRUD, `reorder`, `toggle-active` | `onboarding_screens` |
| `/campaigns`, `/campaigns/create`, `/campaigns/[id]`, `/campaigns/[id]/edit` | Campaign register: name, free-text `source_campaign`, platform, dates, planned budget. No analytics. | `/campaigns` CRUD | `campaigns` |
| `/customer-supports-operation-kanban` (Inbound), `/customer-supports-marketing-kanban` (Outbound), `/customer-supports-seo-kanban` (SEO); list views `/customer-supports-operation`, `/customer-supports-marketing` | Lead (CustomerSupport) kanban and table: create, edit, change status (reason required for terminal statuses), assign or bulk-assign agent, qualification checklist, bulk WhatsApp, import xlsx, create a reservation from a lead | `GET/POST/PATCH/DELETE /customer-supports`, `POST /customer-supports/{id}/assign`, `/bulk-assign`, `GET /customer-supports/assignable-users`, `POST /customer-supports/import`, `GET /customer-supports/download-sample-sheet`, `POST /customer-supports/send-whatsapp`, `/leads-qualifications` CRUD + `by-customer-support/{id}` | `customer_supports_inbound` / `_outbound` / `_seo` |
| `/support-tickets`, `/support-tickets/[id]` | In-app support chat with clients and guests: claim, assign, stage, close, media | `/support-tickets` (+`config`,`stats`,`unread-count`,`agents`,`settings`), `/{id}/messages`, `/{id}/messages/media`, `/{id}/read`, `/{id}/stage`, `/{id}/claim`, `/{id}/assign`, `/{id}/close`, `/{id}/close-request/dismiss`; Reverb | `support_tickets` |
| `/whatsapp-inbox` | Shared WhatsApp number inbox (QR session) | `/whatsapp/session/{status,qr,reconnect,logout}`, `/whatsapp/chats`, `/whatsapp/chats/{id}/messages` | `whatsapp.manage` |
| `/notifications`, `/notifications/sent/[id]` | Push to everyone / clients / doctors / guests / specific users, scheduled sends, sent log with per-recipient delivery/read | `POST /notifications/send-{global,to-clients,to-doctors,to-guests,to-specific}`, `/notifications/scheduled` CRUD, `GET /notifications/sent`, `/sent/{id}`, `/sent/{id}/recipients`, `/sent/filter-options` | `notifications` |
| `/abandoned-reservations` | Draft and Failed reservations for follow-up. Same table as reservations, plus bulk personal coupons. | `GET /reservations?abandoned=true&include_statistics=true&…`, `POST /coupons/bulk-personal`, `POST /reservations/create-payment-whatsapp` | `reservations` (+`coupons` for the coupon panel) |
| `/reservations` | Main reservation table, statistics cards, create (B2C or B2B), edit, view, invite doctors, payment link or invoice by WhatsApp, confirm cash, import, export | `GET /reservations?include_statistics=true`, `GET /reservations/{id}`, `POST /reservations`, `PATCH /reservations/{id}`, `PATCH /reservations/{id}/status`, `DELETE /reservations/{id}`, `POST /reservations/invite-doctors/{id}`, `POST /reservations/create-payment-whatsapp`, `POST /reservations/{id}/send-invoice-whatsapp`, `POST /reservations/import`, `GET /reservations-sample-sheet`, `POST /b2b/reservations`, `GET /centers/{id}/b2b-context` | `reservations` + `reservations_{create,edit,delete,export,import,invite_doctors,send_payment_whatsapp}` |
| `/reservations/reviews` | Patient reviews: publish toggle, show on package | `GET /reservations/reviews`, `/reservations/review/{id}`, `POST …/toggle/{id}`, `…/toggle-show-on-package/{id}` | `reservations` |
| `/b2b-sessions` | Verify B2B (center) sessions before invoicing | `GET /b2b/sessions`, `POST /b2b/sessions/{id}/verify`, `/unverify`, `/verify-bulk` | `b2b.sessions.verify` |
| `/offers`, `/offers/create`, `/offers/[id]/edit`; `/packages` | Packages and offers (catalog) + package FAQs | `/packages` CRUD, `/packages/{id}/faqs` | `packages` |
| `/services`, `/categories` (`/maincategories` page) | Service and category catalog | `/services`, `/categories` CRUD | `services`, `categories` |
| `/centers` | B2B centers: service prices, statement of account (PDF/send), receipts (create/allocate/void), aging | `/centers` CRUD, `/centers/{id}/service-prices`, `/statement`, `/statement/pdf`, `/statement/send-preview`, `/statement/send`, `/account-summary`, `/receipts`, `/receipts/{id}/allocate`, `/receipts/{id}/void` | `centers` |
| `/clients`, `/clients/[id]` | Patients list and profile: statistics, wallet, doctors seen, national ID/nationality edit | `GET /clients?include_statistics=true`, `/clients/{id}`, `/clients/{id}/doctors`, `PUT /clients/{id}`, `/clients/{id}/wallet`, `/wallet/transactions`, `POST /clients/{id}/wallet/{deposit,withdraw}` | `patients` |
| `/doctors`, `/doctors/[id]` | Doctors list (workload statistics), profile with session history, patients, wallet, bulk price | `GET /doctors?include_statistics=true`, `/doctors/{id}` (history filters), `/doctors/{id}/patients`, `POST /doctors/bulk-price`, `/doctors/{id}/wallet` + `deposit/withdraw` | `doctors` |
| `/groups` | Doctor groups (used to filter invitations) | `/groups` CRUD | `doctors-groups` |
| `/doctor-targets`, `/doctor-targets/[id]`, `/doctor-targets/dashboard` | Session targets and incentives: create, activate, retarget, adjust, preview, approve, timeline, reports export | `/doctor-targets` CRUD, `/{id}/activate`, `/retarget`, `/adjust`, `/preview`, `/approve`, `/timeline`, `/doctor-targets/dashboard`, `/doctor-targets/reports` (blob) | `doctor_targets…` [Unknown exact key] |
| `/withdrawals` | Approve or reject doctor withdrawal requests | `GET /withdrawal-requests`, `POST /{id}/approve`, `POST /{id}/reject` | `withdrawals.approve` |
| `/invoices`, `/invoices/[id]` | B2C invoices + ZATCA: issue, submit, retry, revalidate, cancel, credit/debit notes, XML, QR, PDF, export | `/invoices` CRUD, `/invoices/{id}/{issue,cancel,credit-note,debit-note}`, `/zatca/invoices…` | `invoices` (`invoices_assistant` limits editing) |
| `/b2b-invoices`, `/b2b-invoices/[id]` | B2B invoices from verified sessions: preview, issue, retry, notes, send, PDF/XML | `/b2b/invoices…` | `b2b.invoices.issue` |
| `/contracts` | B2B/sales contracts, notes, communication log, attachments | `/contracts…` | `Contracts` |
| `/coupons` | Market coupons (rules, limits, targeting) | `/coupons` CRUD, `GET /coupons/{id}` | `coupons` |
| `/kpis`, `/kpis/users/[userId]`, `/kpis/doctors/[doctorId]` | Staff and doctor activity KPIs | `GET /reports/user-activity` (+`/{id}`, `/filter-options`, `?export=true`), same for `/reports/doctor-activity` | `user_reports`, `doctor_reports` |
| `/activity-logs` | Audit log | `GET /activity-logs`, `/{id}`, `/filter-options` | `activity-logs` |
| `/permissions`, `/roles`, `/users` | Access control, staff users | `/permissions`, `/roles`, `/users` CRUD | `permissions`, `roles`, `users` |
| `/otp-codes` | View, edit, or extend client/doctor OTPs (support workaround) | `GET /otp-codes`, `PUT /otp-codes/{type}/{id}`, `POST …/extend-expiration` | none set in menu [Verified] |
| `/countries`, `/cities`, `/states`, `/addresses`, `/nationalities` | Master data | CRUD on each | per item |
| `/geo-regions`, `/geo-regions/create`, `/geo-regions/[id]/edit`, `/geo-regions/[id]/visits` | Geofence polygons with push text + optional market coupon; visit log | `/geo-regions` CRUD, `toggle-active`, `GET /geo-regions/{id}/visits` | `geo_regions` |
| `/exercises`, `/exercises/rehabilitation-review`, `/exercise-programs` | Exercise library and home programs sent to clients | `/exercises…`, `/exercise-programs…`, `POST /exercise-programs/{id}/send` | `exercises` |
| `/settings` | System settings: payment, **abandoned-booking recovery**, **welcome wallet**, rate colours, SEO, app links, banners, terms | `GET /settings`, `PUT /settings/{id}` (whole `setting` object) | `settings` |
| `/media-folders`, `/media-gallery`, `/landing-pages`, `/landing-builder…`, `/offers-popups…` | Media, landing pages and offer pop-ups for the website/app | `/landing-pages…` etc. | `media_*`, `landing_pages`, `settings` |
| `/looker-studio-report`, `/looker-studio-mobile-app` | Embedded Looker Studio iframes | none (iframe) | `looker_studio_report` |

### B2. Routes present but not in the menu

| Route | Status | Tag |
|---|---|---|
| `/work/*` (dashboard, departments, projects, items, my-work, board, workflows) | Internal work-management. Menu entry commented out. Uses `/work/*` API when `NEXT_PUBLIC_WM_BACKEND=laravel`, otherwise mock data. | [Verified] |
| `/analytics` | Template analytics demo with static data | [Inferred] |
| `/InstorePromotion_report`, `/NewInstalledPOSM_report`, `/NewInstalledSoftPOSM_report`, `/Sampling_report`, `/benchmark_report`, `/launched_models_report`, `/sales*`, `/stock*`, `/retailers`, `/stores`, `/products`, `/brands`, `/features*`, `/journeys`, `/targets`, `/inquiries`, `/todolist`, `/log_requests`, `/employee-places`, `/supsupcategories` | Left over from a previous retail project that used this codebase. `file-upload.tsx` still falls back to that project's API host. Not Home Healers. | [Verified] code; [Inferred] dead |
| `/tables/*`, `/multi-step`, `/forms/*`, `/auth/otp-*`, `/auth/forgot-password-*`, `/coming-soon`, `/maintenance`, `/blank`, `/welcome` | Template pages | [Inferred] unused |

---

## C. Core flows, step by step

The dashboard has **no analytics/tracking events** (no SDK). The "event" column is always "none". The only audit trail is the back-end `activity-logs` [Verified].

### C1. Sign-up / login / OTP / Nafath / guest
- Sign-up: **Not present** (staff are created in `/users`).
- OTP / Nafath / guest: **Not present** for staff. Related: `/otp-codes` lets support staff **read and override** client/doctor OTPs (`PUT /otp-codes/{type}/{id}`, `extend-expiration`) [Verified]. Read this as a sign that app OTP delivery fails often enough to need a manual workaround [Inferred].
- Login:
  1. `/auth/login` form → `POST /api/admin/login {email,password}` [Verified `src/framework/auth.ts`].
  2. Response used: `data.token`, `data.user.{id,email,name.en}`, `data.permissions[].name`, roles.
  3. Stored: cookie `auth_token`, cookie `userId`, `localStorage.permissions`, `localStorage` roles, next-auth JWT (no permissions, to keep the cookie small).
  4. Redirect to `/{locale}`. Error: toast "User doesn't exist…" and storage cleared.
  5. After login the browser asks for notification permission and registers an FCM web token via `POST /push-tokens` [Verified `src/lib/firebase/push-token-lifecycle.ts`].

### C2. Browse services / categories / packages / offers / banners
Customers don't browse here. Staff **manage** the catalog that the apps and website show:
1. `/services`, `/categories`, `/packages` + `/offers` (package FAQs), `/highlights`, `/onboarding-screens`, `/offers-popups`, `/landing-pages`, website CMS `/attachments?section_id=…` → CRUD on the matching endpoints (B1).
2. Search: list endpoints take `search`/`*_like` params. **Search terms are not logged** anywhere [Verified: plain query params].
3. No "impressions/views" data for banners, offers, highlights or pop-ups comes back to the dashboard. There are no view/click counters [Verified: no such fields in columns].

### C3. Create a booking (staff-assisted, `reservation_source = Dashboard`)
Entry points: `/reservations` "Create" (`create-reservation-entry.tsx` → choose B2C or B2B), a lead card on the kanban ("create reservation" with `leadData`), or bulk import xlsx.

1. Staff open the form (`reservations-form.tsx`). Tabs: Patient → Booking → Billing → Details.
2. Patient: existing `patient_id` **or** guest fields (`patient_name, patient_mobile, patient_email, patient_national_id, patient_gender, patient_country, patient_date_of_birth, patient_city/state`).
3. Booking: `service_id`, `category_id`, main `doctor_id`, `address_city`, `address_state`, `address_link` (Google Maps link, free text). There is no structured address or geo point [Verified].
4. Sessions: `sessions_count` → that many rows in `dates[]` with `{id?, date, time, time_period (morning/…), doctor_id, status, start_time?, end_time?}`. The doctor can be set per session. There is **no availability check** in the UI. Any doctor can be put on any slot [Verified: no availability call].
5. Billing: `session_price`, `sub_total`, `fees` + `fees_type` (`15%` VAT or zero-rated), `total_amount` computed on the client, `remaining_payment`, `transaction_reference` (free text), `customer_tier` (default Arabic "normal"), `cc`, `paid` (0/1, set by hand), `source_campaign` (fixed enum, prefilled from the lead), `center_id` (only when `source_campaign = center`).
   - **No `package_id`**, **no coupon entry**, **no payment method/provider** on the dashboard form [Verified: grep `package|coupon|payment_method` in `reservations-form.tsx` = none].
6. Details: `status` (1–8), `status_reason` (**required** when status is 4 Canceled or 6 Failed, from a fixed list; `payment_timeout` cannot be chosen), `pain_location`, `notes`, `operation_notes`, `rework` (integer counter).
7. Submit → `POST /reservations` (create) or `PATCH /reservations/{id}` (edit), with `lead_id` when it came from a lead. B2B → `POST /b2b/reservations` (`b2b-reservation-form.tsx`, prices from `GET /centers/{id}/b2b-context?service_id=`).
8. `reservation_source` is **not sent** by the form. It is a hidden field and the server decides it [Verified `reservations-form.tsx` `onSubmit`]. Reservations with source `Application` or `Website` are **locked**: billing fields cannot be edited and `transaction_reference` is kept [Verified `reservation-source.ts`].
9. Success: toast, list and lead queries refetch. Error: first Laravel validation message in a toast, and the tab with the error is highlighted.
10. Invite doctors (instead of assigning directly): `/reservations` row → `invite-doctors-modal.tsx` → loads **all** doctors via `GET /api/doctors/list` (Next proxy, paginates 100 at a time), filters on the client by group/name → `POST /reservations/invite-doctors/{id} {doctor_ids}`. The dashboard **does not show** who accepted or declined [Verified: no invitation status read].

### C4. Payment
Customer payment SDK flows (Telr, Tamara, Tabby, wallet) are **not present** on the dashboard. What staff can do:

| Action | Steps | API | Captured |
|---|---|---|---|
| Send a payment link | Row action "WhatsApp payment" (hidden by `shouldHidePaymentLink`) | `POST /reservations/create-payment-whatsapp {reservation_id}` | Toast only. The dashboard does not show whether the link was opened or paid [Verified] |
| Confirm cash | `confirm-cash-payment-modal.tsx` → choose next status (default Reviewing) | `PATCH /reservations/{id}/status {status, paid:true}` | Who confirmed is only in the back-end activity log [Inferred] |
| Mark paid by hand | Form field `paid` + `transaction_reference` (free text) | `PATCH /reservations/{id}` | No provider, amount received or date received is captured [Verified] |
| Send invoice | Row action "WhatsApp invoice" (confirm dialog shows the mobile) | `POST /reservations/{id}/send-invoice-whatsapp` | Toast only |
| Refund | **Not present** as a flow. Closest options: wallet `withdraw` adjustment, invoice credit note | `/clients/{id}/wallet/withdraw`, `/invoices/{id}/credit-note` | Refund reason is free text [Verified] |

Shown to staff: a `payment_status` badge (pending / paid / failed / cash_pending) on rows and in the view modal [Verified `columns.tsx`, `reservation-view-modal.tsx`]. The **payment provider and the provider transaction id are not shown** [Verified: no field read].

### C5. Abandoned booking
1. Back end (per `dashboard-abandoned-booking-recovery-settings.md`, not verified here): every 5 minutes, Application/Website reservations in Draft or Failed, with payment `pending`/`failed`, older than the delay and younger than 24 h, get **one** message (in-app + push). If the coupon option is on, the message includes a personal coupon.
2. Staff configure it in `/settings` → Payment section → `PaymentSection.tsx` + `AbandonedMessageEditor.tsx`: `abandoned_payment_reminder_enabled`, `abandoned_payment_coupon_delay_minutes` (1–1440), `abandoned_payment_coupon_enabled`, `abandoned_payment_coupon_percent` (1–100), message title/body ar/en with `{name} {percent} {code}`. Saved via `PUT /settings/{id}` with the **whole** `setting` object [Verified].
3. Staff follow up by hand on `/abandoned-reservations` (`GET /reservations?abandoned=true`, default month-to-date):
   - Select rows → **Bulk personal coupons** panel → `POST /coupons/bulk-personal {customer_ids[], create_coupon, discount{type,value}, has_expiration, expires_at, notification_channels[push_notification|sms|whatsapp]}`. Response per customer: `coupon_code`, `coupon_created`, channel status `sent|queued|skipped|failed` [Verified `src/types/bulk-personal-coupon.ts`].
   - Or send a payment link by WhatsApp (C4).
4. Gaps: the page does **not** show `abandoned_reminder_sent_at`, the auto-coupon code/id, `client_last_activity_at`, the step where the user dropped, or whether the reservation was later paid. The bulk coupon request carries **customer IDs, not reservation IDs**, so a staff-issued coupon cannot be linked back to the booking it was meant to recover [Verified].
5. A pending back-end request (`backend-abandoned-message-text-and-coupon-source.md`) asks for `market_coupons.source = abandoned_booking` and `coupon_source` on redemptions, because today redemptions **cannot be told apart** from normal coupons [Verified in the doc; implementation status Unknown].
6. Export on this page calls `GET /abandoned-reservations?export=1`. This route is probably not registered on the back-end (the list itself uses `/reservations?abandoned=true`). The `abandoned=true` flag is also not forwarded [Verified `export-button.tsx`; route existence Unknown].

### C6. After booking: reminders, rescheduling, cancellation, rework
| Sub-flow | How it works on the dashboard | Tag |
|---|---|---|
| Reminders to patients | Not configured here, except abandoned recovery and welcome-wallet expiry. Session reminders are [Unknown] (back-end scheduler). | [Verified] absence |
| Rescheduling | Staff edit `dates[].date/time/doctor_id` in the form → `PATCH /reservations/{id}`. **No reschedule reason, no counter, no history** in the payload. The old slot is overwritten. The `start_time/end_time` of unchanged rows are re-sent so they are not reset. | [Verified] `reservations-form.tsx` `onSubmit` |
| Reservation cancellation | Status → 4 Canceled, with `status_reason` required from `client_request, price_too_high, payment_failed, no_doctor_available, outside_coverage, schedule_conflict, patient_unreachable, health_condition, wants_insurance, duplicate_booking, test_booking, other`. `other` requires notes. | [Verified] `dashboard-enums.ts`, `reservation-form-schema.ts` |
| Session cancellation | `dates[].status = cancelled`. **No reason field** at session level. | [Verified] `dateStatusOptions` |
| Who cancelled (patient vs staff vs system) | Not captured as a field. Only implied by `payment_timeout` (system) and the activity log. | [Verified] |
| Rework | A plain integer `rework` on reservation and on lead. Staff type it in. No reason, no link to the original session or doctor. | [Verified] |
| `seen` | Reservation flag (Yes/No column, `seen_count`/`unseen_count`), meaning "staff opened it" [Inferred]. | [Verified] column |

### C7. Session day
- Attendance and signature are **read-only** here. The view modal shows per session `doctor_attended` and `has_signature` ("attended, not signed") [Verified `reservation-view-modal.tsx` ~L646–691].
- Completion: staff can set a session `completed` or the reservation `status = 5` by hand [Verified]. Doctor-app completion is [Unknown] from here.
- B2B sessions must be **verified** by staff (`/b2b-sessions` → `POST /b2b/sessions/{id}/verify` or bulk) before invoicing [Verified].
- Ratings: `/reservations/reviews` lists reviews, toggles publish and "show on package". `rating` per doctor comes from the doctors statistics. The prompt to rate is not part of the dashboard [Verified].

### C8. Wallet, welcome bonus, coupons, referrals
- Wallet: `/clients/[id]` and `/doctors/[id]` → `GET /{owner}/{id}/wallet`, `/wallet/transactions`. Manual adjustment `POST /{owner}/{id}/wallet/{deposit|withdraw} {amount, reason, idempotency_key}` [Verified `src/framework/utils/index.ts` `wallet.adjust`].
- Welcome bonus: `/settings` → `WelcomeWalletSection.tsx`: `welcome_wallet_enabled`, `_amount`, `_expiry_days`, credit/expiry notification toggles, `_expiry_reminder_hours`, title/body texts ar/en [Verified]. There is **no report** on bonus credited / used / expired, or conversion after bonus [Verified absence].
- Coupons: `/coupons` form fields `code, name{en,ar}, type (percent|fixed), value, max_discount, starts_at, ends_at, max_redemptions, daily_limit, per_client_limit, min_order_subtotal, eligible_user_type, first_booking_scope, first_booking_category_id, is_active, global, service_ids, free_service_ids, city_ids, country_ids, phone_numbers, insurance_types, patient_segments`. The list shows `redemptions_count` only. **No discount total, no revenue from coupon bookings, no ROI** [Verified `coupons/columns.tsx`, `coupons-form.tsx`].
- Geo-region coupons: a region can hold `market_coupon_id` [Verified `region-form.tsx`].
- Referrals: only a `referral_id` column on reservations and a `referral` value in the `source_campaign` enum. No referral program screen [Verified].

### C9. Chat and support
| Channel | Flow | Data shown |
|---|---|---|
| Support tickets (in-app) | List with tabs and `client_id`/`guest_id` filters → claim/assign → messages (text/media, cursor paging) → stage `in_progress/resolved` → close (note) or dismiss the client's close request. Reverb for live updates. | `first_response_at`, `resolved_at`, `closed_at`, `closed_by`, `open_assigned_count`, `GET /support-tickets/stats` [Verified]. No CSAT, no ticket category/tag, no link to a reservation [Verified absence] |
| WhatsApp inbox | One shared WhatsApp session (QR login). List chats, read messages, send text. | No link from a chat to a lead or reservation [Verified absence] |
| Lead WhatsApp blast | `POST /customer-supports/send-whatsapp {status, message}` sends to **all leads in one status**. | Nothing about delivery or replies is returned [Verified] |
| Doctor ↔ patient chat | **Not present** in the dashboard. | — |

### C10. Notifications
1. `/notifications` → audience (global / clients / doctors / guests / specific users picked from a list) + `title`, `body` (ar/en), `deep_link`, `data_json`, optional `filters` → `POST /notifications/send-*` or `/notifications/scheduled` [Verified `send-form.tsx`, `scheduled-form.tsx`].
2. Sent log: `recipient_count`, `queued_count`, `delivered_count`, `read_count`, per recipient `push_status`, `delivered_at`, `read_at`, `lang`, `source`, `creator` [Verified `sent-table.tsx`, `sent-recipients-table.tsx`].
3. **No conversion data** (booking or payment after the notification) [Verified absence].
4. SMS: only as a channel inside bulk personal coupons. WhatsApp: payment link, invoice, lead blast, inbox. There is no general SMS screen [Verified].
5. Geo regions: polygon + `push_title/push_body` + optional coupon + `priority` + `expires_at`. Visit log `/geo-regions/{id}/visits`: `client`, `day`, `entered_at`, `notified_at`, `status`, `skip_reason` [Verified]. **No booking or coupon redemption after the visit** [Verified absence].
6. Staff inbound notifications: bell (`/dashboard-notifications`, unread count polled) + FCM web push [Verified].

### C11. Admin-specific operations

| Workflow | Steps / API | Gaps seen |
|---|---|---|
| Lead handling (call center) | Kanban per type → card → edit (`PATCH /customer-supports/{id}`). Lead fields include `source_campaign`, `lead_source`, `ads`, `ad_set`, `ads_name`, `offer`, `communication_channel` (WhatsApp/Call/Lead Form), `communication_times`, `call_count`, `first_call_time`, `last_call_result`, `rework`, `status` (draft/new/possible/follow_up/negotiation/success/failed/closed), `status_reason` (13 fixed reasons) → qualification checklist (8 yes/no questions → `qualified`) → "create reservation" (C3, sends `lead_id`). Drag between columns → `PATCH` with status; a reason modal is forced for terminal statuses. Assign: `/{id}/assign`, `/bulk-assign`. | `ads`, `ad_set`, `ads_name`, `call_count`, `first_call_time`, `last_call_result` are **typed by hand** (no telephony or ad-platform integration) [Verified `suport-form.tsx`] |
| Reservation ops | Table (columns: id, patient, service, category, doctor, dates, sessions_count, status, payment badge, paid, total_amount, billing_type, center, city, state, source_campaign, customer_tier, rework, referral_id, seen, notes, pain_location, created_at). Header filters: `status_equal`, `paid_equal`, `source_campaign_equal`. Filter panel: date range, `center_id`, `billing_type`. Back-end drill-down `filter=unassigned|same_day|same_day_unassigned|unscheduled_sessions|single_session_clients` comes through the statistics cards' `link`. | No filter for `reservation_source`, `payment_status`, provider, doctor, city or `status_reason` in the panel [Verified `filter-element.tsx`] |
| Assignment | Direct: doctor per session in the form. Or invite doctors (C3 step 10). | No time-to-assign metric. The back-end says it will never send `average_time_to_assign_hours` [Verified doc] |
| Invoicing B2C | `/invoices` → issue → ZATCA submit/retry/revalidate → credit/debit notes → PDF/XML/QR → export. | — |
| Invoicing B2B | `/b2b-sessions` verify → `/b2b-invoices` preview → issue → send email/WhatsApp → `/centers` statement & receipts (allocate to invoices, void) and aging. | — |
| Doctor targets | create (`doctor_ids, start_date, end_date, required_sessions, incentive_amount`) → activate → (retarget / adjust `completed_sessions` + reason) → preview → approve → reports export. | Manual `adjust` overrides counted sessions [Verified] |
| Withdrawals | list → approve / reject (`rejection_reason`). | — |
| Pricing | `POST /doctors/bulk-price`; center service prices. | — |
| Reports staff export | Any list with Export → server xlsx using the current URL filters. KPI exports. Doctor-target reports. ZATCA export. | What is exported often is [Unknown]. Exports are not logged on the client |

---

## D. Data captured vs. data missing

### D1. Sent by the dashboard but probably unused for analytics
| Data | Where | Note |
|---|---|---|
| `lead_id` on staff-created reservations | `POST/PATCH /reservations` | Enables lead → booking conversion. The statistics already return `conversion_by_city`, `conversion_rate` by `source_campaign` [Verified] |
| Lead call-center fields `ads`, `ad_set`, `ads_name`, `offer`, `communication_times`, `call_count`, `first_call_time`, `last_call_result`, `last_call_total_duration` | `/customer-supports` | Typed by hand, so data quality is low [Inferred]. Only `by_offer`, `by_communication_channel`, `by_communication_times` are aggregated [Verified doc] |
| `status_reason` on leads and reservations | forms | Already aggregated (`by_failure_reason`, `by_cancellation_reason`) [Verified] |
| `rework` counter | lead + reservation | Aggregated only for leads (`by_rework`) [Verified doc] |
| Notification `deep_link`, `data_json` | `/notifications/*` | Could be used to attribute bookings that follow a notification. No back-end join is known [Unknown] |
| `idempotency_key` + `reason` on wallet adjustments | wallet | Free-text reason. Not categorized [Verified] |

### D2. Cheap to send or record, not sent today
| Missing | Cheapest fix |
|---|---|
| Reason + actor for **session** cancellation and for **reschedules** | Add `cancel_reason`/`reschedule_reason` to `dates[]` in the form. Back end keeps a `reservation_date_changes` history |
| Coupon ↔ reservation link for staff recovery coupons | Send `reservation_ids[]` (not only `customer_ids`) to `POST /coupons/bulk-personal`. Store it on the coupon |
| Provider and received amount for manual payments | Add `payment_method` (cash / bank transfer / link) + `amount_received` + `received_at` to the cash-confirm modal |
| Which staff member did assignment / invites, and when | Back end only: timestamps on `reservation_dates.doctor_id` changes and on invitation responses |
| Doctor invitation outcome | Back end: `invited_at`, `responded_at`, `response` per doctor; show it in the view modal |
| Lead → reservation link when the patient later books in the app themself (lead reason `registered_via_app`) | Back end match on mobile. Dashboard can only show it |

### D3. Third-party analytics
- **None in this client.** No events to mirror [Verified].
- Looker Studio iframes show an external dataset (likely GA4/Firebase from the apps and website) that is **not in the back-end database** and cannot be joined to reservations [Inferred; data source Unknown].

### D4. How `source_campaign` / `reservation_source` are set from the dashboard
| Field | Set by | What makes it wrong |
|---|---|---|
| `reservation_source` | The server. The form never sends it. Dashboard-created reservations are `Dashboard` [Inferred from field being hidden + locked logic]. | A call-center agent who books **on the website/app for** the patient makes it `Website`/`Application` [Inferred]. Imported xlsx reservations: value [Unknown] |
| `source_campaign` on reservation | Staff pick from the 15-value enum. Prefilled from the lead's `source_campaign`. Can be left empty, which shows as "Not specified". | (1) Free choice, no validation against the lead. (2) Coarse: `instagram` does not say which campaign. (3) The Campaigns module's free-text keys are not in the enum (C5). (4) Edits overwrite the value with no history |
| `source_campaign` on lead | Staff pick from the same enum. SEO leads force `communication_channel = Lead Form`. | Same as above. Lead-form leads may arrive with a value set by the back-end [Unknown] |
| `center_id` | Only when `source_campaign = center` | Cleared automatically when the campaign changes [Verified] |

---

## E. Funnel instrumentation (staff-side funnels)

| Funnel step | Reliable, queryable back-end record? | Table / field |
|---|---|---|
| Lead created | **Yes** | `customer_supports.created_at`, `type`, `source_campaign` |
| Lead first contacted | **Partly** | `first_call_time` (typed by hand), `first_response_time_avg_minutes` (doc) |
| Lead status changes (new → follow_up → success/failed) | **Partly** | Current `status` + `status_reason`. Transitions only in `activity-logs` [Inferred] |
| Lead qualified | **Yes** | `leads_qualifications.qualified` + 8 answers |
| Lead → reservation | **Yes** for staff-created bookings | `reservations.lead_id`. **No** when the patient self-books |
| Reservation created (Dashboard) | **Yes** | `reservations.created_at`, `reservation_source` |
| Doctor invited / accepted | **Partly** | Invitation records exist on the back-end [Inferred]. Not visible here. No response time |
| Doctor assigned | **Partly** | `reservation_dates.doctor_id` (current only, no timestamp) |
| Payment link sent | **No** (dashboard view) | Endpoint exists. Nothing comes back [Verified] |
| Payment confirmed (cash/manual) | **Partly** | `paid`, `payment_status`. No method/amount/date for manual payments |
| Abandoned reminder sent | **Yes (back end)**, **not shown** | `reservations.abandoned_reminder_sent_at`, `abandoned_coupon_id` |
| Recovery coupon redeemed | **No (not distinguishable)** | `market_coupon_redemptions` without a source (doc) |
| Staff bulk recovery coupon → booking | **No** | Coupon tied to the customer only |
| Session completed | **Yes** | `reservation_dates.status`, `doctor_attended`, `has_signature` |
| Session cancelled / rescheduled | **Partly** | Status only. No reason, no actor, no history |
| Reservation cancelled / failed | **Yes** | `status` + `status_reason` (required) |
| Review submitted | **Yes** | `reservation_reviews` |
| Notification sent → read | **Yes** | sent log `delivered_at`, `read_at` |
| Notification read → booking | **No** | — |
| Geo-region entered → notified | **Yes** | `geo_region_visits.entered_at`, `notified_at`, `skip_reason` |
| Geo notification → booking / redemption | **No** | — |

---

## F. Pain points and known issues (ranked by impact)

| # | Issue | Impact | Evidence |
|---|---|---|---|
| F1 | **Security: unauthenticated Next.js API routes use a hard-coded Sanctum bearer token committed to git.** `GET /api/clients/list` and `GET /api/doctors/list` return **every** client / doctor (all pages). `GET /api/statistics/reservations/{monthly,weekly}` do the same. These routes don't check the caller, and `middleware.ts` excludes `/api/*`. If deployed, anyone who knows the URL can likely download all patient records [Inferred: not tested, per rules]. **Rotate the token and add auth to these routes.** Token value not repeated here. | Critical (PII) | [Verified] `src/app/api/clients/list/route.ts` L4, `src/app/api/doctors/list/route.ts` L4, `src/app/api/statistics/reservations/*/route.ts` L4, `src/middleware.ts` matcher |
| F2 | Next-auth `authorize` logs the submitted credentials, including the password, with `console.log` on the server. `useLogin` logs the login response, which contains the token, in the browser. | High | [Verified] `auth-options.ts` ("Making login request with:"), `src/framework/auth.ts` |
| F3 | The `/api/statistics/aggregates` proxy logs the full response with `console.log` on each call (business data in server logs). | Medium | [Verified] `src/app/api/statistics/aggregates/route.ts` |
| F4 | The doctor picker loads **all doctors** (and the client picker **all clients**) through the proxy, page by page, on each modal open. This gets slower as data grows. | Medium (slow screens) | [Verified] `invite-doctors-modal.tsx`, `api/*/list/route.ts` |
| F5 | Statistics dashboard: the permission list is read from `localStorage` once. A permission change needs a re-login. A "Statistics updated" toast fires on every filter change. The status filter is missing `PendingPayment (8)`. | Low–Medium | [Verified] `statistics/dashboard/index.tsx`, `filters.tsx` |
| F6 | Abandoned page export likely hits a non-existent endpoint and drops `abandoned=true` (C5.6). | Medium | [Verified] code; endpoint [Unknown] |
| F7 | Staff override OTPs by hand (`/otp-codes`). This points to OTP delivery problems in the apps. | Medium (support load) | [Verified] screen; cause [Inferred] |
| F8 | Manual payment marking: no method, amount or date, and `transaction_reference` is free text. Reconciliation must happen outside the system. | High for finance | [Verified] |
| F9 | Lead attribution fields (`ads`, `ad_set`, `ads_name`) and call data are typed by hand. There is no telephony or ad-platform integration. | High for marketing analytics | [Verified] |
| F10 | `PUT /settings/{id}` sends the **whole** settings object. Two admins saving at the same time can overwrite each other's keys. | Medium | [Verified] `site-settings` usage; [Inferred] race |
| F11 | Many template and legacy-project pages and a fallback URL to another project's API are still in the build. They add confusion and maintenance cost. | Low | [Verified] B2 |
| F12 | Docs show the back-end and front-end agreeing "do not mock" lists. Several PDF-spec widgets (capacity, ROAS, CPL, targets) cannot be built. | — | [Verified] `docs/FRONTEND_DASHBOARD_HANDOFF.md` |

---

## G. Gaps against the five features

| Feature | What the dashboard can provide today | What is missing | Smallest change |
|---|---|---|---|
| 1. Booking funnel + abandoned recovery | Screen and settings for recovery, list of abandoned reservations, bulk coupons, `seen` flag, status/reason counts | The dashboard has no client-side funnel steps (the apps own them). Reminder-sent and coupon fields are not shown. Recovery redemptions can't be told apart. Staff coupons have no reservation link. | **Back end:** `market_coupons.source` + `coupon_source` on redemptions (already requested). Add `abandoned_reminder_sent_at`, `abandoned_coupon_code`, `recovered_at` to the reservation resource. **Dashboard:** 3 columns + a "Recovered?" filter on `/abandoned-reservations`. Send `reservation_ids[]` with bulk coupons |
| 2. Channel & cohort economics | `source_campaign` enum on leads and reservations. `conversion_rate`/`cost_ratio` by `source_campaign`. Client LTV, new/returning, repeat rate. Campaign register with planned budget | Granularity is the channel, not the campaign (C5). No actual spend. `reservation_source` (app/web/dashboard) is not crossed with `source_campaign`. No acquisition date per patient by channel | **Back end:** let the reservation and lead `source_campaign` accept active Campaign keys (or add `campaign_id`). Add `spend` entries per campaign per month. Then cohort by first paid booking month × channel. **Dashboard:** campaign picker in the lead and reservation forms |
| 3. Capacity vs demand | Demand: `sessions_by_city`, `reservations_by_state`, doctors `by_city.doctors_served_count`, `scheduled_sessions` per doctor, calendar | **No supply data at all.** Doctors have no working hours or availability, and the back-end has refused capacity keys. Invites are sent with no availability check | **Back end:** a doctor availability table (weekly template + exceptions) or at minimum `doctor.service_city_ids` + `max_sessions_per_day`. Record the invite → accept/decline time. **Dashboard:** a filter by city/specialty in the invite modal and a "demand vs doctors" table |
| 4. Cancellation & quality drivers | `by_cancellation_reason`, `cancellation_by_city`, per-doctor `cancellation_rate` + `rating`, reviews, lead `by_failure_reason` | Session-level reasons, reschedule history, actor (patient/staff/doctor/system), rework reason. Attended-but-unsigned is only shown per row | **Dashboard:** reason select on session cancel and reschedule. **Back end:** `reservation_date_events` (type, reason, actor, old/new slot). Count of `doctor_attended && !has_signature` per doctor |
| 5. Payments reconciliation + coupon ROI | `paid/unpaid/cash_pending/remaining_payment` counts and amounts, gross/collected/pending revenue, `collection_rate`, ZATCA invoice states, B2B receipts and aging, coupon `redemptions_count` | Provider-level settlement (Telr/Tamara/Tabby fees, payouts, refunds). Manual-payment method/amount/date. Coupon discount given vs revenue. Welcome-wallet cost and usage | **Back end:** `payment_transactions` view per provider with fee and settlement date, plus a `/admin/coupons/{id}/performance` endpoint (redemptions, discount total, booking revenue, repeat bookings). **Dashboard:** method/amount/date in the cash-confirm modal. Performance tab on a coupon |

---

## H. Opinion: top 5 ideas (ranked)

| # | Idea | Question it answers | Data needed | Effort | Risk |
|---|---|---|---|---|---|
| 1 | **Unify attribution: a `campaign_id` (or Campaign key) on leads and reservations, plus monthly spend per campaign** | Which campaign, not just which platform, brings paying patients who return, and at what cost? | Campaign FK on `customer_supports` + `reservations`. Spend rows. Existing `lead_id` | M | Historical data stays at channel level. Agents must pick correctly (prefill from the lead) |
| 2 | **Reservation and session event log** (status, reschedule, cancel, assign, invite response, payment confirm), each with actor + reason + timestamp | Why and when do bookings fail? How long does assignment take? Who cancels? | New `reservation_events` table written by the back-end on each mutation. Dashboard sends reasons | M | Write volume (small). Old data has no events |
| 3 | **Doctor availability / coverage** (city + weekly hours) and an invite → accept funnel | Where and when do we lack doctors? Which doctors decline most? | Availability table, invitation response timestamps | M–L | Doctors must keep it up to date (the doctor app must add a screen) |
| 4 | **Recovery & promotion ROI panel** (abandoned auto-coupon, staff bulk coupons, geo-region coupons, welcome wallet) | Does each incentive bring paid bookings that would not have happened anyway? | `coupon.source`, reservation link, redemption → paid reservation join. Holdout share (e.g. 10 % no-coupon) | S–M | A holdout means some users get no coupon. Needs agreement |
| 5 | **Payment reconciliation view per provider** | How much was charged vs settled vs refunded per provider and day? What is stuck in `cash_pending` or `pending`? | Provider webhooks stored with fee and settlement. Manual payment method/amount/date | M | Provider APIs differ. Tamara/Tabby settlements are delayed |

Not on the briefing's list but cheap: fix F1 first. Then add **lead response-time SLA by agent**. Most of it is already in `follow_up_aging` / `by_agent`, and it only needs a widget on the statistics dashboard.

---

## I. Open questions

| Question | Who likely knows |
|---|---|
| Is the `/api/clients/list` proxy deployed and reachable publicly? Is the committed token still valid? | DevOps / back-end lead |
| Does `GET /api/admin/abandoned-reservations?export=1` exist? | Back-end |
| Which value does `reservation_source` get for xlsx-imported reservations and for bookings agents make in the app for a patient? | Back-end (`ReservationController` / import job) |
| Does the back-end already store doctor invitation responses with timestamps? | Back-end |
| Has the `market_coupons.source` request (`backend-abandoned-message-text-and-coupon-source.md`) been implemented? | Back-end |
| What data feeds the two Looker Studio reports (GA4? Firebase? DB export)? | Marketing / whoever owns the Looker reports |
| Exact permission key for Doctor Targets in the menu (truncated in the menu file read) | Front-end (this repo) |
| Which xlsx exports staff run daily, and for what | Operations / finance staff |
| Is the Work Management module (`/work/*`) used in production with the Laravel back-end or mock data? | Product owner |

---

## Checklist

**Flows covered:** C1 (staff login only), C2 (catalog management), C3 (staff-assisted booking + B2B + invites), C4 (staff payment actions), C5 (abandoned recovery settings + manual follow-up), C6 (reschedule/cancel/rework), C7 (attendance view, B2B verification, reviews), C8 (wallet, welcome bonus, coupons, geo coupons), C9 (tickets, WhatsApp inbox, lead blasts), C10 (push, scheduled, sent log, geo regions), C11 (lead handling, ops, invoicing B2C/B2B, targets, withdrawals, pricing, exports).

**Flows skipped (and why):** customer sign-up/OTP/Nafath/guest (staff app only). Customer browsing, search and offer clicks (the apps and website own them). Payment SDK flows and webhooks (not in this client). Doctor ↔ patient chat (not present). Doctor-app schedule/accept/complete (doctor app). Market app orders/cart (no screens here, except coupons).

**Three most important gaps:**
1. **Attribution is channel-level and typed by hand.** The Campaigns module's keys can't be selected on leads or reservations, and there is no spend data, so channel or campaign economics are not possible (C5, D4, G2).
2. **No supply side and no event history.** There is no doctor availability, invitation responses aren't visible, and session cancels and reschedules have no reason, actor or history. So capacity planning and quality analysis are blocked (G3, G4, E).
3. **Incentives and money can't be traced to outcomes.** Recovery and staff coupons aren't linked to reservations or redemptions, manual payments have no method/amount/date, and there is no per-provider settlement (G1, G5).

Also urgent, outside the analytics scope: **F1**, the hard-coded token and unauthenticated proxy routes that expose the full client list.

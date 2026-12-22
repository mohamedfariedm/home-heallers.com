# Referrals — Admin dashboard tasks

**Audience:** dashboard developers (repo `home-heallers.com`, branch from `development`)
**Backend branch:** `feature/referrals` (built on `tamara`)
**Test server:** `https://development.home-healers.com` (once the branch is deployed there)
**Full plan:** `docs/referrals/REFERRAL_IMPLEMENTATION_PLAN.md`

## 1. What this is

Phase 1 of the referral program:

- **Client invites client.** A client shares a code. The friend gets a booking coupon. When the
  friend's first booking is paid and completed, the inviter gets a wallet gift balance after a
  hold period.
- **Influencer codes.** The admin creates influencers and their deals (a readable code, an amount
  per qualified invitee and a budget). Influencers are paid by bank transfer through monthly
  statements in the dashboard. Influencers are **not** dashboard users and have no login: they
  see their own numbers in the client app.
- **No refunds.** When a booking is cancelled the system cancels or takes back the reward on its
  own. When a person must act, operations and admins get a WhatsApp message with a link to a
  dashboard page, plus a dashboard notification. Those links must open the pages in section 4.

Every change to settings, influencers, deals, reviews and statements is recorded with the user and
the time, and shown in the audit log.

| # | Page | Route (must match) | Permission |
|---|---|---|---|
| A | Referral settings and programs | `/referrals/settings` | view: `referrals.view` or `referrals.settings`; save: `referrals.settings` |
| B | Influencers and deals | `/referrals/influencers`, `/referrals/influencers/{id}` | view: `referrals.view` or `referrals.influencers`; save: `referrals.influencers` |
| C | Referrals list | `/referrals` | `referrals.view` |
| D | Referral details | **`/referrals/{id}`** | `referrals.view`; review buttons: `referrals.review` |
| E | Risk review | `/referrals/flags` | view: `referrals.review` or `referrals.view`; act: `referrals.review` |
| F | Influencer statements | `/referrals/payouts`, **`/referrals/payouts/{id}`** | `referrals.payouts` |
| G | Overview report | `/referrals/overview` | `referrals.view` |
| H | Audit log | `/referrals/audit-logs` | `referrals.view` |

The routes in **bold** are sent in WhatsApp messages as
`https://dashboard.home-healers.com/ar/referrals/{id}` and
`https://dashboard.home-healers.com/ar/referrals/payouts/{id}`. If you choose different paths,
tell the backend: the base is the `REFERRAL_DASHBOARD_URL` setting, but the paths are in code.

The permissions are created by a migration and given to the `admin` role. Add one menu group
"Referrals" in `src/layouts/hydrogen/menu-items.tsx`, with each item's `permissions` as in the
table. The group's permissions:
`referrals.view,referrals.settings,referrals.influencers,referrals.review,referrals.payouts`.

### Common rules

- Base URL: `/api/admin/referrals`. Staff token only (a client token gets `403`).
- Every save accepts an optional `reason` (max 500 characters), stored in the audit log. Show an
  optional "Reason for change" field on every save form.
- Validation errors are standard Laravel `422`: `{ "message": "...", "errors": { "field": ["..."] } }`.
  Messages are in the request language (`language` / `Accept-Language` header).
- Lists are standard Laravel paginators: `data`, `current_page`, `last_page`, `per_page`, `total`
  (resources wrap them as `data`, `links`, `meta`).
- Money is in SAR. Show it with two decimals.

## 2. Page A — Settings and programs

### `GET /settings`

```json
{
  "data": {
    "settings": {
      "referral_enabled": false,
      "link_window_days": 30,
      "claim_attempts_per_hour": 5,
      "budget_alert_percent": 80,
      "risk_claims_per_day": 10,
      "updated_by": null,
      "updated_at": "…"
    },
    "programs": [
      {
        "key": "client_client",
        "label": { "ar": "عميل يدعو عميل", "en": "Client invites client" },
        "phase": 1,
        "available": true,
        "referrer_type": "client",
        "invitee_role": "client",
        "allowed_reward_types": ["fixed"],
        "allowed_benefit_types": ["fixed", "percent"],
        "is_active": false,
        "referrer_reward_type": "fixed",
        "referrer_reward_value": 50,
        "reward_expiry_days": 90,
        "invitee_benefit_type": "fixed",
        "invitee_benefit_value": 50,
        "invitee_max_discount": null,
        "invitee_benefit_days": 90,
        "min_booking_amount": null,
        "required_sessions": 1,
        "hold_days": 7,
        "referral_expiry_days": 90,
        "monthly_cap": 10,
        "terms_text": { "ar": null, "en": null },
        "updated_by": null,
        "updated_at": "…"
      }
    ]
  }
}
```

Five programs are returned. Show the phase 2 ones (`available: false`) as disabled cards with
"Coming later".

### `PUT /settings` (global)

Send only the fields that changed.

| Field | Label | Rule |
|---|---|---|
| `referral_enabled` | Referral program on | boolean (main switch) |
| `link_window_days` | Invitation link valid for (days) | 1–365 |
| `claim_attempts_per_hour` | Wrong code attempts allowed per hour | 1–100 |
| `budget_alert_percent` | Alert when an influencer budget reaches (%) | 1–100 |
| `risk_claims_per_day` | Hold rewards when one code gets more than this many invitations in 24 hours | 1–1000 |

### `PUT /programs/{key}`

Send only the fields that changed. Unknown `key`: `404`.

| Field | Label | Rule |
|---|---|---|
| `is_active` | Program on | boolean |
| `referrer_reward_type` | Inviter reward type | one of `allowed_reward_types` |
| `referrer_reward_value` | Inviter reward (SAR) | ≥ 0. Not used by influencer programs: the deal sets the amount. |
| `reward_expiry_days` | Wallet reward expires after (days) | 1–3650 or null |
| `invitee_benefit_type` | Friend's coupon type | one of `allowed_benefit_types` |
| `invitee_benefit_value` | Friend's coupon value | ≥ 0; ≤ 100 for percent |
| `invitee_max_discount` | Maximum discount (SAR) | percent coupons only |
| `invitee_benefit_days` | Friend's coupon valid for (days) | 1–3650 |
| `min_booking_amount` | Minimum first booking (SAR, after discounts) | ≥ 0 |
| `required_sessions` | Completed sessions needed | 1–100 |
| `hold_days` | Hold before paying (days) | 0–365 |
| `referral_expiry_days` | Friend must qualify within (days) | 1–3650 |
| `monthly_cap` | Max rewards per inviter per month | ≥ 1 or null (no limit) |
| `terms_text` | Terms | `{ "ar": "...", "en": "..." }` |

Turning a program on is refused (`422` on the field) until its values are complete: reward value
above zero (not for influencer programs), reward expiry (client inviter), coupon type, value and
days, minimum booking amount, and terms in **both** languages. Show the field errors next to the
fields.

Changes apply to new invitations only. An invitation keeps the terms it started with.

**History tab:** `GET /audit-logs?entity_type=referral_settings` and
`GET /audit-logs?entity_type=referral_program&entity_id=client_client`.

## 3. Page B — Influencers and deals

### Influencers

| Method | Path | Body / query |
|---|---|---|
| GET | `/influencers` | `search` (name or mobile), `status` (`active` / `inactive`), `per_page` |
| POST | `/influencers` | `name` (required), `mobile` (required, Saudi number), `note`, `status` |
| GET | `/influencers/{id}` | — (includes `deals`) |
| PUT | `/influencers/{id}` | any of `name`, `mobile`, `status`, `note`, plus `reason` |

```json
{
  "id": 4,
  "name": "Sara",
  "mobile": "0511111111",
  "status": "active",
  "note": "Instagram",
  "app_account_linked": true,
  "deals_count": 1,
  "deals": [ /* deal objects */ ],
  "created_by": 12,
  "created_at": "…",
  "updated_at": "…"
}
```

- The mobile is saved in one format, and must be unique among influencers.
- `app_account_linked`: whether a client account with this mobile exists, so the influencer can
  see their numbers in the app. When it is `false`, show a hint: "Ask the influencer to sign up
  in the app with this number".
- Setting `status` to `inactive` stops all their codes at once.

### Deals

| Method | Path | Body |
|---|---|---|
| POST | `/influencers/{id}/deals` | `code`, `program_key`, `fixed_amount`, `budget_cap`, `starts_at`, `ends_at`, `is_active` |
| PUT | `/influencers/{id}/deals/{dealId}` | any of `fixed_amount`, `budget_cap`, `starts_at`, `ends_at`, `is_active`, plus `reason` |

```json
{
  "id": 9,
  "influencer_id": 4,
  "code": "SARA50",
  "share_url": "https://home-healers.com/home?ref=SARA50",
  "program_key": "influencer_client",
  "fixed_amount": 40,
  "budget_cap": 4000,
  "budget_reserved": 360,
  "budget_spent": 800,
  "budget_remaining": 2840,
  "starts_at": "2026-12-01T00:00:00+03:00",
  "ends_at": null,
  "is_active": true,
  "is_running": true,
  "created_by": 12,
  "created_at": "…"
}
```

- `code`: 3–20 English letters or digits, saved in upper case, unique across all codes. It
  cannot be changed later; neither can `program_key`. Today the only choice is
  `influencer_client`.
- `fixed_amount`: paid per qualified invitee. Changing it applies to new invitations only.
- `budget_cap`: null means no limit. It cannot be lower than reserved + spent.
- Show a budget bar: spent, reserved (promised to invitees who have not qualified yet), remaining.
- `is_running` = active and within its dates.

**Who creates a deal cannot approve that influencer's statement** (section 7). Show the creator.

## 4. Pages C and D — Referrals

### `GET /` (list)

Filters (all optional): `status`, `program_key`, `reward_status`, `influencer_id`, `referrer_id`,
`deal_id`, `invitee_id`, `source` (`link` / `manual`), `code`, `flagged=1` (only with open flags),
`from`, `to` (claim date, `YYYY-MM-DD`), `per_page` (max 100).

```json
{
  "data": [
    {
      "id": 812,
      "program_key": "influencer_client",
      "status": "qualified",
      "source": "link",
      "referrer": { "id": 31, "type": "influencer", "owner_id": 4, "name": "Sara", "code": "SARA50" },
      "invitee": { "id": 5521, "name": "…" },
      "reward": { "id": 77, "amount": "40.00", "currency": "SAR", "method": "transfer", "status": "approved" },
      "open_flags": 0,
      "claimed_at": "…",
      "qualified_at": "…",
      "expires_at": "…"
    }
  ],
  "current_page": 1, "last_page": 3, "per_page": 20, "total": 51
}
```

Statuses:

| Referral `status` | Meaning |
|---|---|
| `registered` | Code used, waiting for the first qualifying booking |
| `qualified` | First booking paid and completed |
| `expired` | Did not qualify in time |
| `cancelled` | Booking cancelled, or rejected in review (`cancelled_reason`) |

| Reward `status` | Meaning |
|---|---|
| `pending` | On hold until `release_at`, or held by an open flag |
| `approved` | Hold over. Client: paid to the wallet within the hour. Influencer: waiting for a statement. |
| `paid` | In the wallet / transferred |
| `cancelled` | Booking cancelled before payment |
| `reversed` | Booking cancelled after payment (`reversed_amount` taken back) |

Reward `method`: `wallet` (client inviter), `transfer` (influencer), `settlement` (specialist,
phase 2).

### `GET /{id}` (details)

Returns the list fields plus:
- `invitee.mobile` and `invitee.deleted`
- `terms` (the terms frozen when the code was used)
- `budget_reserved`
- `coupon`: `code`, `is_active`, `ends_at`, `used`
- `qualifying_reservation`: `id`, `status`, `payment_status`, `total_amount`. Link it to the
  reservation page.
- `reward` with `release_at`, `approved_at`, `paid_at`, `cancelled_at`, `reversed_at`,
  `reversed_amount`, `status_reason`, `payout_id` (link it to the statement), `wallet_bonus_grant_id`
- `risk_flags`: see section 5
- `timeline`: what happened, oldest first

```json
"timeline": [
  { "action": "referral.qualified", "field": "status", "old_value": "registered", "new_value": "qualified", "reason": null, "actor": null, "at": "…" },
  { "action": "reward.created", "field": "amount", "old_value": null, "new_value": "40.00", "reason": null, "actor": null, "at": "…" },
  { "action": "risk.approved", "field": "risk_flag", "old_value": "claim_spike", "new_value": "approved", "reason": "Known family", "actor": { "id": 3, "name": "Mona" }, "at": "…" }
]
```

`actor: null` means the system did it. Group rows with the same `action` and time into one
timeline entry. Labels for `action`:

| `action` | Label |
|---|---|
| `referral.qualified` / `referral.expired` / `referral.cancelled` | Qualified / Expired / Cancelled |
| `reward.created` / `.approved` / `.paid` / `.cancelled` / `.reversed` | Reward created / approved / paid / cancelled / taken back |
| `reward.skipped` | No reward: monthly limit reached |
| `risk.flagged` / `risk.approved` / `risk.rejected` | Held for review / Approved in review / Rejected in review |
| `coupon.deactivated` | Friend's coupon switched off |
| `alert.*` | Operations were alerted |

Show review buttons (section 5) on this page when the referral has open flags.

## 5. Page E — Risk review

Two rules open a flag when a code is used. A flag never refuses the code: the friend keeps the
coupon. It **holds the reward** until someone reviews it.

| `reason` | Meaning |
|---|---|
| `claim_spike` | The code got more than `risk_claims_per_day` invitations in 24 hours (`details.claims_24h`, `details.limit`) |
| `same_device` | The inviter and the friend use the same phone |

| Method | Path | Body | Permission |
|---|---|---|---|
| GET | `/flags` | `status` (default `open`; also `approved`, `rejected`), `reason`, `per_page` | `referrals.review` or `referrals.view` |
| POST | `/flags/{id}/approve` | `note` (optional) | `referrals.review` |
| POST | `/flags/{id}/reject` | `reason` (**required**) | `referrals.review` |

Flag object:

```json
{
  "id": 15,
  "referral_id": 812,
  "reason": "claim_spike",
  "reason_label": { "ar": "…", "en": "Many invitations for one code within 24 hours" },
  "details": { "claims_24h": 14, "limit": 10 },
  "status": "open",
  "reviewed_by": null,
  "reviewed_at": null,
  "note": null,
  "created_at": "…"
}
```

- **Approve:** the reward is released on the next hourly run, if no other flag is open.
- **Reject:** the referral is cancelled, no reward is paid, the influencer budget is freed and the
  friend's coupon is switched off if no booking used it. Ask for confirmation.
- A flag that was already reviewed gives `422`.

Each row links to `/referrals/{referral_id}`.

## 6. Page G — Overview report

`GET /overview?from=YYYY-MM-DD&to=YYYY-MM-DD` (default: the last 30 days)

```json
{
  "data": {
    "from": "2026-11-23",
    "to": "2026-12-22",
    "currency": "SAR",
    "claims": 51,
    "qualified": 18,
    "expired": 3,
    "cancelled": 2,
    "rewards": { "pending": 300, "approved": 80, "paid": 520, "cancelled": 40, "reversed": 50 },
    "reward_cost": 850,
    "cost_per_qualified": 47.22,
    "open_flags": 2,
    "draft_payouts": 1,
    "by_program": [ { "program_key": "client_client", "claims": 30, "qualified": 10, "reward_amount": 500 } ],
    "daily": [ { "date": "2026-11-23", "claims": 2, "qualified": 0 } ]
  }
}
```

Suggested layout:
- cards: claims, qualified, conversion (qualified / claims), reward cost, cost per qualified
  invitee, open flags (link to page E), draft statements (link to page F)
- a line chart of `daily` claims and qualified
- a table of `by_program`

`reward_cost` = pending + approved + paid − taken back. Coupon discounts are not included.

## 7. Page F — Influencer statements

Statements are made automatically on the 1st of each month at 07:00, for the previous month, as
drafts. Admins get a WhatsApp message with the link. Money is transferred outside the system.

Flow: **draft → approved → paid**

| Method | Path | Body | Notes |
|---|---|---|---|
| GET | `/payouts` | `status`, `period` (`YYYY-MM`), `influencer_id`, `per_page` | |
| POST | `/payouts/generate` | `period` (`YYYY-MM`) | Makes or extends drafts now. A future month gives `422`. |
| GET | `/payouts/{id}` | — | includes `lines` |
| POST | `/payouts/{id}/approve` | — | `422 approver` if the user created one of the influencer's deals; `422 total` if nothing is due |
| POST | `/payouts/{id}/mark-paid` | `transfer_reference` (required, max 120) | Only after approval |
| GET | `/payouts/{id}/export` | — | CSV file (UTF-8 with BOM, so Excel shows Arabic) |

All need `referrals.payouts`.

```json
{
  "data": {
    "id": 21,
    "influencer": { "id": 4, "name": "Sara" },
    "period": "2026-11",
    "total": "120.00",
    "currency": "SAR",
    "status": "draft",
    "lines_count": 4,
    "created_by": null,
    "approved_by": null,
    "approved_at": null,
    "paid_by": null,
    "paid_at": null,
    "transfer_reference": null,
    "created_at": "…",
    "lines": [
      { "id": 90, "reward_id": 77, "referral_id": 812, "code": "SARA50", "claimed_at": "…", "qualified_at": "…", "amount": "40.00", "note": "referral #812" },
      { "id": 93, "reward_id": 51, "referral_id": 640, "code": "SARA50", "claimed_at": "…", "qualified_at": "…", "amount": "-40.00", "note": "reversal of referral #640" }
    ]
  }
}
```

- `created_by: null` means the monthly job made it.
- A **negative line** takes back a reward that was paid on an earlier statement, after its booking
  was cancelled. It is only added when the statement stays above zero; otherwise it waits for the
  influencer's next earnings.
- If a reward on an **approved** statement is cancelled, the statement goes back to **draft**, and
  admins get a WhatsApp message not to transfer. Show a warning banner on drafts that were
  approved before (check the audit log for `payout.line_removed`).
- "Mark as paid" opens a dialog for the bank transfer reference.
- Export: download with the auth header (fetch as a blob), file name
  `referral-statement-{id}-{period}.csv`.
- Each line links to `/referrals/{referral_id}`.

## 8. Page H — Audit log

`GET /audit-logs` with filters `entity_type`, `entity_id`, `field`, `action`, `actor_id`, `from`,
`to`, `per_page`.

```json
{
  "id": 501,
  "actor_type": "user",
  "actor": { "id": 3, "name": "Mona" },
  "action": "program.updated",
  "entity_type": "referral_program",
  "entity_id": "client_client",
  "field": "monthly_cap",
  "old_value": "10",
  "new_value": "5",
  "reason": "Ramadan campaign",
  "ip": "…",
  "created_at": "…"
}
```

`entity_type` values: `referral_settings`, `referral_program`, `influencer`, `influencer_deal`,
`referral`, `referral_reward`, `referral_payout`, `referrer`. One row per changed field.

## 9. Dashboard notifications

The backend sends these through the existing dashboard notifications (bell and web push):

| Event key | When | `action.entity` | Open |
|---|---|---|---|
| `referral.manual-action` | Someone must act: part of a wallet reward was already spent, a paid influencer reward was taken back, or a wallet payment failed | `referral` | `/referrals/{id}` |
| `referral.risk-review` | A referral was held for review | `referral` | `/referrals/{id}` |
| `referral.payout-ready` | A statement was made or extended | `referral_payout` | `/referrals/payouts/{id}` |
| `referral.payout-reopened` | An approved statement went back to draft: do not transfer | `referral_payout` | `/referrals/payouts/{id}` |
| `referral.budget-alert` | An influencer budget reached the alert percent, or is used up | `influencer` | `/referrals/influencers/{id}` |

Add the cases to `getDashboardNotificationHref` in `src/lib/firebase/notification-routing.ts`:

```ts
case 'referral':
  return id != null ? `/referrals/${id}` : '/referrals';
case 'referral_payout':
  return id != null ? `/referrals/payouts/${id}` : '/referrals/payouts';
case 'influencer':
  return id != null ? `/referrals/influencers/${id}` : '/referrals/influencers';
```

## 10. QA checklist (development server)

1. A user with only `referrals.view` can open pages C, D, E, G and H, but every save button is
   hidden, and the API answers `403` if called.
2. Turning on `client_client` with empty terms shows the error under the terms field. Fill it in,
   save with a reason, and the audit log shows the user, the time, old and new values, and the
   reason.
3. Create an influencer and a deal with code `TEST10`, 40 SAR per invitee and a budget of 100. A
   code `test10` for a second deal is refused as taken.
4. Use the code from the app with two new clients: the budget bar fills, and the budget
   notifications appear (80% reached, and used up). A third new client gets `budget_reached`.
5. A referral held by `claim_spike` (set `risk_claims_per_day` to 1) shows in the flag list. Reject
   without a reason: refused. Reject with a reason: the referral becomes cancelled.
6. Generate the current month's statement. The user who created the deal gets an error on approve;
   another user approves; mark as paid with a reference. The rewards become paid and the deal's
   spent amount grows.
7. Export the statement and open it in Excel: Arabic names display correctly.
8. Click a WhatsApp or bell notification link: it opens the right referral or statement.

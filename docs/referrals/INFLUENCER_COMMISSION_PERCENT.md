# Influencer commission: a percentage or a fixed amount

Status: **built** (backend branch `tamara`, dashboard branch `development`). Deploy the backend and
run `php artisan migrate` before deploying the dashboard.

## 1. The rule

- Each influencer code earns **either** a fixed amount per friend **or** a percentage. The admin
  chooses it when adding the influencer and can change it at any time.
- A percentage is taken from **the friend's first qualifying booking, what the friend actually pays**
  (`total_amount` of the booking: after the coupon, and including VAT where VAT is charged). Later
  bookings earn nothing.
- The maximum (`budget_cap`) is the most the influencer can earn from the code, in total. There is
  no maximum per friend. Empty means no limit.
- A change applies to **new friends only**. A friend who already used the code keeps the terms they
  joined with.
- The commission is stored on the code, so a second code can have different terms. The general
  settings page has no influencer commission.

Example, 10% and a maximum of 1,000 SAR:

| Friend's first booking | Left of the maximum | Influencer earns |
|---|---|---|
| 300 | 1,000 | 30 |
| 800 | 970 | 80 |
| 1,500 | 60 | 60 (what is left), then the code refuses new friends |

## 2. When the money is reserved

| Moment | Fixed amount | Percentage |
|---|---|---|
| Friend uses the code | The amount is reserved. Refused with `budget_reached` when it does not fit | Nothing is reserved. Refused with `budget_reached` only when nothing is left |
| Friend qualifies | Reward with the fixed amount | Percentage × booking, limited to what is left, reserved now |
| Nothing left when the friend qualifies | Cannot happen | The friend qualifies, no reward (`reward.skipped`, reason `influencer_limit_reached`) |
| Booking cancelled | The reservation is released | Same |

What is left = maximum − reserved − **paid**. Before this change, paid money was not subtracted, so a
code could pass its maximum after a statement was paid. That is fixed for both kinds.

## 3. API

Existing codes are `fixed` with their current amount. A request without `commission_type` still
means a fixed amount for a new code, and leaves the type as it is for an existing one.

Code (deal) object, new or changed fields:

```json
{
  "commission_type": "percent",
  "commission_percent": 10,
  "fixed_amount": null,
  "commission_label": { "ar": "10% من أول حجز لكل صديق", "en": "10% of each friend's first booking" },
  "created_by_user": { "id": 12, "name": "Mona", "email": "mona@example.com" }
}
```

| Field | Rule |
|---|---|
| `commission_type` | `fixed` or `percent` |
| `commission_percent` | required for `percent`: above 0, up to 100, 2 decimals |
| `fixed_amount` | required for `fixed`: above 0. `null` for a percentage |

- `POST /influencers` accepts an optional `deal` object (`code`, `program_key`, the fields above,
  `budget_cap`, dates). The influencer and the code are saved together or not at all. Errors come as
  `deal.code`, `deal.commission_percent`…
- `PUT /influencers/{id}` accepts an optional `deal` with its `id`, to change the person and the
  commission in one step with one `reason`.
- `POST` and `PUT /influencers/{id}/deals` accept the same fields.
- `GET /influencers` now includes each influencer's `deals`.
- Rewards and statement lines have `calculation`:
  `{ "type": "percent", "percent": 10, "base_amount": 1500, "limited": true }`. `limited` means the
  influencer reached the maximum and got less than the full percentage.
- The statement CSV has two new columns before `amount`: `booking_amount` and `percent`.

## 4. Who made the change

- Every commission change is in the audit log, one row per changed field, on the code
  (`entity_type=influencer_deal`).
- `actor`, `created_by_user`, `updated_by_user`, and a statement's `created_by`, `approved_by` and
  `paid_by` all have `id`, `name` and `email`.
- The dashboard shows the name and email everywhere, including the general activity log. Clicking
  either opens `/kpis/users/{id}`. That page needs the `user_reports` permission; without it the name
  and email are plain text.

## 5. QA

1. Add an influencer with 10% and a maximum of 1,000. The list shows "10%".
2. A new friend uses the code: nothing is reserved. Their first booking of 500 is paid and a session
   completed: the influencer earns 50, and the referral shows "10% of 500".
3. Change to 8% with a reason. A friend from before still earns the influencer 10%; a new one 8%. The
   audit log shows the change with the name and email.
4. Change the same code to a fixed 40: new friends earn 40.
5. Near the maximum, the last friend earns only what is left, and the next new friend gets
   `budget_reached`.
6. Old codes such as `DEMO10` still show their fixed amount and work as before.

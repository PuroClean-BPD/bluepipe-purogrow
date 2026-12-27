# BluePipe AI OS — Phase 1A + 1B

## Source and deployment

- Before/rollback commit: `927fef0667e7332620a9ed7f5e20715564746ccc` (matches the requested SHA).
- Forward migration: `drizzle/migrations/0013_bluepipe_ai_os.sql`, applied December 27, 2026 UTC.
- Rollback: `supabase/rollback/20261226_bluepipe_ai_os.down.sql`, saved, not applied. It drops only OS tables; separately remove only os-ingest and the OS route/module. OS data is deleted by this explicitly requested rollback, so export it first if needed.
- Count backup: `docs/backups/20261226/monthly-counts.json` (actual capture December 27 UTC).
- Only `os-ingest` was submitted for function deployment. Deployment succeeded December 27, 2026 UTC; submitted source hash `a44308b206e5fa711e74bdb639a424f9456b06b4de8377d14497a9e266cb615b`.
- Deployed function ID/version are not exposed by the available deployment result or current logs; do not infer them. Live function boot observed at `2026-12-27T01:57:32Z`; live missing/wrong-secret POST returns 401, GET 405, OPTIONS 200.
- OS_INGEST_SECRET is set: **yes**. Its value was saved through the secure shared-secret form, never handled by code generation, written to a file or logged. Copy it into n8n only through your secure credential configuration.
- `supabase/config.toml` is unchanged: it has only project settings, no existing function list. The function's own secret check is authoritative; the deployed default permits reaching that check without a JWT.
- Frontend remains an unpublished draft; source commit uses both `[skip netlify] [skip ci]`.

## Ingestion endpoint

POST the **os-ingest function URL shown in Cloud → Functions → os-ingest**. Its endpoint path is `/functions/v1/os-ingest` on this project's Cloud API origin (the application already has that origin in its managed Cloud configuration). Do not post to the marketing site's `/functions/v1` path.

Headers:

```text
Content-Type: application/json
x-os-ingest-secret: [value copied from the secure secret form into n8n credentials]
```

Do not supply an anonymous key or user JWT in place of this header. Secrets belong only in n8n's credentials/header configuration, never inside JSON rows or dashboard code.

Common envelope:

```json
{
  "source": "prospects",
  "kind": "prospects",
  "rows": [],
  "run": {"started_at": "2026-12-27T01:00:00Z", "status": "ok"}
}
```

`source` is the workflow name (letters, digits, underscores, spaces or hyphens, maximum 120 characters). Use `prospects` and `stripe` as canonical sources, and `riley_gbp_posts` / `riley_gbp_followups` for the Riley feed. Other source names also appear in Sync Health. Stripe/prospect sources have a 26-hour freshness window; other feeds use 2 hours.

Each row below is synthetic documentation only; none was ingested into Cloud.

### Prospects

```json
{
  "source": "prospects",
  "kind": "prospects",
  "rows": [{
    "source_key": "prospects-row-unit-1",
    "franchise_business": "Synthetic Business",
    "owner_name": "Synthetic Owner",
    "city_state": "Synthetic City, SC",
    "email": "unit@example.invalid",
    "phone": null,
    "target_package": "Booster",
    "est_monthly_mrr": 1000,
    "stage": "Audit Sent",
    "source": "Prospects sheet",
    "next_action": "Review audit",
    "next_follow_up_date": "2026-12-28",
    "last_touch_date": "2026-12-26",
    "notes": null,
    "sheet_row": 2
  }],
  "run": {"started_at": "2026-12-27T01:00:00Z", "status": "ok"}
}
```

Required: source_key, franchise_business. All other prospect fields are optional/nullable. Packages: Anchor, Riley Alert, Builder, Booster, Dominator. Stages: New Lead, Audit Sent, Call Booked, Proposal Sent, Verbal Yes, Won, Lost. Keep source_key stable when a sheet row moves. The source is the **Prospects** tab of sheet `1WX52RyMPc3sFsHPL85qCxf7Bz-4pOt98N9UFMFVoxzY`; no live sheet fetch, OAuth or new connector was requested or performed.

### Activity

```json
{
  "source": "riley_gbp_posts",
  "kind": "activity",
  "rows": [{
    "source_key": "gbp-unit-1",
    "source": "riley_gbp_posts",
    "event_type": "gbp_weather_post",
    "location_id": "unit-location",
    "franchise_location": "Synthetic Business",
    "title": "Synthetic weather post",
    "status": "posted",
    "detail": {},
    "link_url": null,
    "occurred_at": "2026-12-27T01:00:00Z"
  }],
  "run": {"started_at": "2026-12-27T01:00:00Z", "status": "ok"}
}
```

Required: source_key, source, event_type, occurred_at. Links must be HTTP(S). GBP-post KPI counts event types matching gbp_*post in the last 7 days. Riley check-ins due count Riley rows with status due/pending and absent or elapsed `detail.due_at` ISO timestamp. Use gbp_checkin_post, owner_text and nws_alert for their corresponding event types.

### Daily metrics

```json
{
  "source": "riley_metrics",
  "kind": "daily_metrics",
  "rows": [{"metric_date": "2026-12-26", "metric_key": "gbp_posts", "location_id": "unit-location", "value": 1, "detail": {}}],
  "run": {"started_at": "2026-12-27T01:00:00Z", "status": "ok"}
}
```

Required: metric_date, metric_key, value. location_id defaults to empty string. Numbers must be JSON numbers, not formatted strings.

### Revenue

```json
{
  "source": "stripe",
  "kind": "revenue",
  "rows": [{
    "snapshot_date": "2026-12-26",
    "stripe_customer_id": "",
    "client_slug": null,
    "customer_name": null,
    "package": null,
    "mrr": 1000,
    "currency": "usd",
    "subscription_status": "active",
    "active_subscriptions": 1,
    "past_due": false,
    "detail": {}
  }],
  "run": {"started_at": "2026-12-27T01:00:00Z", "status": "ok"}
}
```

Required: snapshot_date. Empty stripe_customer_id represents the account-level total. Customer rows use their Stripe customer ID. Defaults: mrr 0, currency usd, past_due false, detail {}. MRR is in major currency units, not cents. Revenue and pipeline cards never fabricate an unsynced account total.

### Finalizing a failed or empty workflow

```json
{
  "source": "prospects",
  "kind": "prospects",
  "finalize": true,
  "run": {"started_at": "2026-12-27T01:00:00Z", "status": "error", "error": "Workflow failed"}
}
```

Failed runs cannot carry data rows. Workflow-supplied error strings are intentionally not persisted because they may contain email, phone or credentials; the run stores a safe generic failure reason. An empty successful finalize uses status ok.

Response:

```json
{"ok": true, "kind": "prospects", "rows_upserted": 1, "sync_run_id": "[actual UUID]"}
```

Limits: 1,000 rows and 2,000,000 body bytes, including chunked bodies. Dates must be real YYYY-MM-DD dates; timestamps must include timezone. Unknown row/envelope fields and duplicate conflict keys within one batch are rejected before any data upsert. Every **authenticated POST** records a sync run, including validation failures; unauthorized requests, OPTIONS and GET do not write anything. This intentionally prevents outsiders from writing arbitrary sync history. Upsert is a single database statement per batch. If tracking fails after data is saved, a 503 states rows were saved and retry is safe; no false success is returned.

## Dashboard

- Private lazy /os route, never linked from public navigation/footer/sitemap; temporary noindex,nofollow meta restored on leaving.
- Existing monthly staff sign-in UI and isolated monthlyClient session reused unchanged. OS admin check is separate and live-RPC based; all non-admin identities show Not available and no dashboard data. Existing monthly staff gate still excludes drafter sign-in; this change does not broaden it.
- Scoped dark BluePipe-blue styling; Satoshi; desktop sidebar and phone top navigation.
- Overview, Clients, Riley & GBP, Content & SEO, Pipeline, Revenue, Agents; live charts, package filtering, board/table toggle, correct CT dates/greeting, per-source sync health and 60-second refresh.
- Dashboard reads through the signed-in admin only, paginating every feed until an empty page; no client-side writes or notification sending.
- All feeds are currently empty; only existing monthly client/report data appears live. Charts and populated pipeline/feed tests used browser-only synthetic network responses, not stored fixtures.

## Verification

- 37 app tests pass: 15 OS auth/calculation tests, 12 existing monthly tests, 9 pricing tests and 1 existing example.
- 19 os-ingest Deno tests pass: secret checks, JWT rejection, methods, missing config, all four row kinds, idempotency, invalid stage/package/date, duplicate keys, batch/body caps, error sanitization and tracking failures.
- 36 isolated PGlite OS security/rollback tests pass; synthetic active admin sees rows, anon/non-admin/owner/revoked cases are denied, admin direct writes denied; scoped rollback preserves unrelated data.
- 35 existing monthly-admin Deno tests, 14 drafter SQL tests and 3 staff-retirement SQL tests pass. SQL simulations run in disposable PGlite, not Cloud.
- Browser: live anonymous table denials/sign-in/noindex; real Bill admin dashboard with 25 active clients; all seven views; live secret denials/method responses; synthetic browser-only populated charts/board/filter/feed/revenue; phone layout without page overflow; simulated non-admin UI denial; public home unlinked; no page errors.
- Hosted authenticated ingestion upserts and live non-admin reads were **not exercised**: the saved shared secret is intentionally unavailable to the agent, and no non-admin session was requested/minted. Local tests cover those rules. Have n8n send its first approved batch through its secret credentials for full hosted write verification.
- Database readback confirms five tables, one admin SELECT policy each, no write policies; authenticated has SELECT only, anon has no SELECT, service_role can write.
- Before/after monthly counts: 99 clients, 84 reports, 96 versions, 4 staff. Exact hashes of monthly functions/policies/triggers/client rows/reports/versions/staff, owner credentials/memberships and buckets are unchanged. Existing portal/public/navigation files and existing edge functions are unchanged; only lazy import + /os route added to App.tsx.
- No email, text, notification, real feed import, approval/publication, owner access change, frontend publish or Netlify deployment was performed.

# Monthly drafter backend checkpoint

## Scope and source rollback

Before commit: `c95e2ed46b07915f26b457404d8c141d5bacb1a3`, different from expected `f31fddd26330fc7c3322adbdc37d1eb0f9751f7f`.

User confirmed **backend changes only**, explicitly deferring Silver Spring and 25 real monthly records. No real staff session was requested, minted, read from a credential file or used. No human drafter assignment was made.

Forward: `drizzle/migrations/0012_monthly_drafter_role.sql` (applied).
Down: `supabase/rollback/20261209_monthly_drafter.down.sql` (saved, not applied).
Four CSV before-snapshots: `docs/backups/20261209/monthly_reports.csv`, `monthly_report_versions.csv`, `monthly_clients.csv`, `monthly_staff.csv`. The requested dated paths are retained; actual capture date is December 27, 2026 UTC. No secrets, owner verifiers, codes or report datasets are exported.

## Behaviour

Non-revoked drafters without active monthly memberships may use only create_report, stage_version, stage_upload_begin and stage_upload_commit. Each staging RPC independently checks the role; staging triggers allow only the matching caller-owned staging operations and draft INSERTs. Organization/client creation, transitions, owner provisioning, codes, grants, revocations and cleanup remain admin-only at the endpoint, with unchanged existing RPC rules. Approver/editor endpoint gates remain unchanged; approvers retain approval authority through their existing transition RPC.

Drafter-created reports must be active-client monthly records starting on or after November 1, 2026. Matching client/start/end monthly records return the existing ID without relabelling or changing them; a partial unique index prevents duplicates. Existing admin rules remain on the original branches.

The original RLS helpers did not admit drafters. Their original staff branches were preserved, adding a membership-checked drafter SELECT branch for clients, reports and versions. No direct table write permission was added. All monthly tables still ENABLE and FORCE RLS. Owner JWTs remain denied; owner code access remains published-only and unchanged.

HTML validation is 30,000,000 bytes in both orchestration and the existing SQL payload validator; PDF is 30,000,000 and JSON content is 5,000,000. The private bucket remains capped at **12,582,912 bytes**; larger actual uploads still fail at Storage. Raising that cap was not authorized by this request. Hash, MIME, lease, raw-file readback, audit and draft protections remain in place.

get-report-file admits a valid drafter, rechecks revocation/membership, reads through caller RLS and retains audited 60-second private HTML/PDF links. Content JSON signing was not expanded.

## Deployment evidence

Only monthly-admin and get-report-file were deployed on **2026-12-27 UTC**. No frontend publish or Netlify deployment was requested. Source saving uses both CI/Netlify skip markers to avoid a frontend Git-CD build.

- monthly-admin: function ID `30a14078-057e-4917-9d60-64e95c5721df`, deployed version **41**. Live edge logs show this version at `2026-12-27T01:20:02.559Z` and `01:20:57.156Z`.
- get-report-file: function ID `a63b3abd-f19e-4e35-b917-cab55e57eccd`, deployed version **38**, observed in live logs at `2026-12-27T01:20:04.968Z`.
- Submitted monthly-admin source SHA-256: `e63b051aa1fabe70fdb44515107ac439ffd0485488eddcf80f2ca08f00764e0c`.
- Submitted get-report-file source SHA-256: `2cf6ae71f174c29f60826cafa3afec8c8ed16e73ad6248d3666baa8469a4c1f8`.

The successfully deployed monthly-admin source includes stage_upload_begin and stage_upload_commit. Authenticated live execution of those actions as a drafter is **not tested**; no authorized drafter identity/session exists for this run. Anonymous requests to both staging actions and get-report-file returned 401; monthly-admin OPTIONS returned 200 and GET returned 405. Submitted source hashes are not an independently fetched live bundle hash.

## Tests and preservation

- 35 monthly-admin Deno tests passed, including allowed/denied drafter actions, 30MB validation, signed upload begin/commit, checksum/type rejection, leases, retries, and audit failure handling.
- 14 isolated PGlite SQL tests passed: drafter report/staging/audit, direct-write denial, RLS reads, active-membership and revocation rejection, special/pre-November denial, duplicate prevention, existing admin/approver/editor behaviour, anonymous and former-owner denials, and non-destructive rollback.
- 3 existing isolated staff-retirement SQL tests passed after adding the missing local auth.users fixture needed by the existing cleanup migration.
- 12 existing monthly UI/helper tests passed. Build log reports build OK.

All isolated SQL identities, role assignments, memberships, report versions and approvals exist only in a disposable in-memory test database, never Cloud. Reproduce SQL tests by installing @electric-sql/pglite in a temporary folder, copying scripts/monthly/drafter.test.ts and staff-retirement.test.ts there, then running bun test against those copies from the project root; no app dependency change is needed.

Live readback compared every exported row before/after: **59 reports, 96 version ID/report/version/state rows, 98 client ID/slug/status rows, and 3 staff rows unchanged**. Existing October special reports remain untouched. No version was approved or published in Cloud. No owner code, membership, email, Auth account or existing session was changed by this run. No report/storage file was added or deleted.

The existing code_real_access_enabled flag was already **true** at preflight and remains true; this run did not activate it. Auth sending remains false. Do not interpret this checkpoint as a new owner go-live approval.

## Rollback and Cloud backups

Exact current definitions of all seven staging RPCs and the original role CHECK were saved before migration. The down file also restores the additional helper/trigger definitions and original HTML SQL limit, then drops the stager helper and partial index without deleting data. Redeploy the monthly-admin and get-report-file source from the before commit for code rollback.

**Revoking a drafter alone cannot satisfy the old role CHECK**, because its retained role is still drafter. The down file therefore fails safely before any restoration if any drafter-role row remains, even revoked. Obtain separate authorization for a non-deleting reclassification before exact CHECK restoration; do not delete staff/report/version rows or weaken the CHECK. The disposable SQL tests exercise this stop and exact restoration after local fixture reclassification.

Cloud daily database snapshots are available through **More → Database → Manage → Backups → Restore to this backup**. No backup inventory/timestamp was inspected and no restore was run. Restore rolls back the same database schema and data, permanently loses changes after the selected snapshot, and makes the database temporarily unavailable. Export current data first through More → Database → Manage → Settings → Export project data. Neither snapshots nor database exports include storage files. A source commit is not a database backup.

## Deferred real records

Silver Spring client ID: **not created**. Organization ID: **not created**. No existing Silver Spring client was found at readback. All requested November monthly records are absent; creation is deferred by the user's confirmed backend-only choice. No files or versions will be attached during the future record-creation step.

| Slug | November report ID |
|---|---|
| appleton-wi | Pending — not created |
| auburn-ma | Pending — not created |
| burlington-wi | Pending — not created |
| caseyville-il | Pending — not created |
| charleston-sc | Pending — not created |
| doylestown-pa | Pending — not created |
| king-of-prussia-pa | Pending — not created |
| kingston-ny | Pending — not created |
| lanham-md | Pending — not created |
| lansdale-pa | Pending — not created |
| metairie-la | Pending — not created |
| natick-ma | Pending — not created |
| plymouth-meeting-pa | Pending — not created |
| poughkeepsie-ny | Pending — not created |
| rhode-island | Pending — not created |
| san-rafael-ca | Pending — not created |
| shelby-township-mi | Pending — not created |
| silver-spring-md | Pending — not created |
| south-asheville-nc | Pending — not created |
| south-reno-nv | Pending — not created |
| springfield-va | Pending — not created |
| sterling-va | Pending — not created |
| terre-haute-in | Pending — not created |
| wakefield-ma | Pending — not created |
| warrenton-va | Pending — not created |

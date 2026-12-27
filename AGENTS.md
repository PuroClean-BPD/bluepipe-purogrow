# Architecture rules

- Keep monthly portal code in `src/monthly` with lazy additive routes and a dedicated PKCE auth storage key; this prevents loading the legacy external audit reader into the new portal.
- Monthly JWT report authorization is staff-only through separate `monthly_staff`; historical memberships never authorize owners; code owners use separate credential scopes and live digest-only sessions, never Auth identities or browser claims, to isolate authority.
- Keep all monthly database changes additive and retain data in down migrations; legacy production auth, public audits and existing reports must survive rollback.
- Provision fixtures only through the local privileged test harness using reserved addresses and real Auth sessions; never expose a fixture endpoint, embed credentials, send email, or bypass browser authorization.
- Only the server-gated monthly auth endpoint may send new monthly login emails; its database flag fails closed and existing auth semantics stay unchanged.
- Monthly operations go through `monthly-admin`; admin retains all existing actions while drafter gets only create-report and three staging actions; every DB mutation runs inside its role-checked RPC with an atomic audit row, staging uses a fenced per-request lease bound to a payload fingerprint and never deletes storage (orphans are audited); large reports upload directly to single-use private signed URLs and the server re-verifies size/sha256/type before the same commit RPC (avoids function memory limits); keeps writes audited and retries safe.
- Code login uses a secret-free Netlify cookie broker and independently secured Cloud RPCs; durable global/credential limits precede PBKDF2, and every owner request revalidates generation, expiry, scope and published state with fail-closed auditing.
- Initial code-login commits require both deployment-skip markers; only a separately authorized Netlify deploy may expose the cookie broker.
- Classify staff as synthetic by default in a protected staff column; only separately authorized human bootstrap may mark real staff, so synthetic admins cannot import real reports or stage real verifier scopes.
- Bound streamed JSON reads and whitelist broker outputs; release only successful login reservations, require frozen raw-file hashes before signing/rendering, and preserve calendar date boundaries independently of viewer timezone.

- Staff password entry uses the isolated monthly client and server staff-role readback; it never signs up or emails users, and transition guards preserve approver approval while real imports remain genuine-admin-only.
- Fixture cleanup uses exact protected allowlists, real-admin audit-before-Auth bans and transactional client retirement; retained fixtures cannot authorize reads or new writes, and storage is never deleted.

- Keep SEO pricing and comparison counts in a shared typed data module with concrete pricing tests; this prevents card/table deliverable drift.

- Drafter staging must pass membership/revocation checks in both RPCs and staging triggers; keep owner management and all version transitions admin/approver-only as before, so a staging role cannot become owner authority.

- Keep BluePipe OS in src/os with a lazy /os route and its own admin-only role check using monthlyClient; never modify monthly sign-in semantics or expose OS in public links. OS tables are authenticated admin-read only; os-ingest is the sole application writer and verifies the shared secret before accepting feed data.

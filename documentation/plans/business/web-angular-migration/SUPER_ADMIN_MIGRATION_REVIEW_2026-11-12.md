# Super Admin migration review (web-next → web-angular) — 2026-11-12

Scope: every route a `super_admin` can reach in web-next (`web-next/src/lib/auth/route-access.ts` `superAdminAllowedRoutes`, `superAdminConfig.tsx`) compared with the Angular routes and navigation (`web-angular/src/app/composition/authenticated-routes/*`, `shell/public-api.ts`), then with the plan state (`PLAN.md` S4-A6, `SUPER_ADMIN_PARITY_2026-11-05.md`, `RESUME.md`, `PLAN_REGISTRY.md`, notes ledgers).

Source snapshot: `main` at `be788df`. Method: source reading only. Angular/API test gates and browser checks were not rerun in this review; verification claims below come from the existing feature receipts.

## 1. Verdict

- Functional coverage: all 16 web-next Super Admin destinations now exist in Angular. Countries was the only gap and moved to its production route on 2026-11-12 (section 7).
- The phase is not complete. S4-A6 `angular-super-admin-final-review` is still Active and its exit gate "whole-Super-Admin field/action/permission/view and current-source browser audit" is unchecked.
- Several status documents disagree with each other (section 4).

## 2. Route and screen matrix

| # | Destination | web-next | web-angular | Feature / status | Finding |
| --- | --- | --- | --- | --- | --- |
| 1 | Home / Super Admin dashboard | `/super-admin` (TenantDashboardPage) | `/home` and `/super-admin` → `DashboardPage` | S4-A1, Closed | KPIs match. Global Geography button added 2026-11-12 (D45, requester reverses the 2026-10-30 rejection); opens Countries with `Countries:View`. |
| 2 | Tenant management | `/super-admin/tenants` | `/super-admin/tenants`, `/tenants/new` (full page, D43), `/tenants/:id/edit` | S4-A1, Closed | Intentional deviation: Add Tenant is a full page. |
| 3 | Tenant administrators | `/super-admin/tenant-admins` + sidebar entry | Route kept; no sidebar entry; tab inside Tenant editor | S4-A2, Closed | Intentional deviation recorded 2026-11-08 in the contract. |
| 4 | Countries | `/super-admin/geography/countries` | same (since 2026-11-12, D44); `/dev/countries` is a development redirect | Enabled by D44 | Closed gap. The hosted Report view still depends on PROD-028. |
| 5 | States | `/super-admin/geography/states` | same | Closed | — |
| 6 | Districts | `/super-admin/geography/districts` | same | Closed | — |
| 7 | System audit trail | `/super-admin/audit-trail` | same | S4-A3, Closed | — |
| 8 | System error logs | `/super-admin/error-logs` | same, plus managed report view | S4-A4/A4b/A4c, Closed | Report needs PROD-031; server filters need PROD-030. |
| 9 | Error log settings | `/super-admin/error-log-settings` | same, and Settings → System tab | S4-A4/A5, Closed | — |
| 10 | Settings | `/administration/settings` | same (System + Appearance tabs) | S4-A5, Closed | — |
| 11 | System UI texts | `/super-admin/ui-texts` (redirect) | redirect → `/administration/language-translation` | S4-A5, Closed | — |
| 12 | Health check | `/advanced-tools/health-check` | same | S4-A5, Closed | — |
| 13 | API endpoints (Swagger) | `/advanced-tools/api-endpoints` | same, iframe on API origin | S4-A5, Closed | Host CSP / frame acceptance is an open operations check. |
| 14 | Hangfire dashboard | `/advanced-tools/hangfire-dashboard` via same-origin Next proxy `/hangfire` | iframe directly on API origin `/hangfire` | S4-A5, Closed | Behaviour change: Next proxied with the session cookie; Angular depends on cross-origin cookie and frame policy. Needs hosted proof. |
| 15 | Profile | `/profile` | `/profile` | S4-A7, Closed | — |
| 16 | Change password | `/change-password` | same (profile password tab) | S4-A7, Closed | — |
| — | Global Crystal templates | not in Super Admin allow-list | `/administration/global-crystal-reports` | GCT-1 | Angular-only addition, in its own plan. |
| — | System session (no tenant) | `sessionScope: system` parsed | `sessionScope: system` parsed | FOLLOW-032, Open | Implemented in both clients; hosted acceptance still open. |

## 3. Open items that block "phase complete"

| ID | Item | Owner | Blocks |
| --- | --- | --- | --- |
| S4-A6 | Whole-Super-Admin field/action/permission/view browser audit (EN/AR, light/dark, 390/1440, keyboard) | Web | Phase closure |
| PROD-028 | Hosted Countries report (render 400 / catalog 503) | Reporting + Ops | Countries production route |
| PROD-030 | Hosted SQL proof of audit/error-log server filters and export | Platform + Ops | Release |
| PROD-031 | Managed RPT/PDF for system error logs | Reporting | Error-log report |
| FOLLOW-032 | Hosted acceptance of the independent Super Admin system session | Platform/Security | Release |
| PROD-019 | Full deployed baseline journey and catalog publication | Web + Ops | Release |
| RISK-020 | Initial bundle 572 kB over the 500 kB warning budget | Web | Release review |
| — | Hangfire/Swagger iframe on API origin: CSP, cookie SameSite, frame-ancestors | Ops | Advanced tools in production |

## 4. Documentation drift

| Document | States | Should state |
| --- | --- | --- |
| `PLAN_REGISTRY.md` row `web-angular-migration` | "S3-A8 angular-countries-pilot-acceptance is sole Active preflight" | S4-A6 final review Active (as PLAN.md §0) |
| `RESUME.md` | Checkpoint 2026-11-06, S4-A4c sole Active | S4-A5/A7/A4a closed; S4-A6 Active |
| `SUPER_ADMIN_PARITY_2026-11-05.md` rows 3, 8, 9 | Queued | Closed under S4-A5 (navigation, UI texts, advanced tools) |
| `SUPER_ADMIN_PARITY_2026-11-05.md` row 10 | Queued | Active (S4-A6) |
| `PLAN.md` line beginning "States/Districts, Tenant Management…" | "System Error Logs and Settings source preflight is Active" | Historical; mark superseded |
| `PLAN.md` §0 / registry "Next retained" | web-next retained | Requester 2026-11-12: web-next is being retired; it stays a read-only reference for remaining ports |

## 5. Decisions needed

1. Resolved by D44. web-next retirement: record it as a migration-plan decision, and say whether the S4-A6 audit still compares against a running web-next or against frozen source and existing receipts.
2. Resolved by D52 (2026-12-18). Mobile: requester confirmed Super Admin screens stay web-only (`web-angular`), exempt from `mobile-react` parity (reaffirming D48).
3. Resolved by D44 (route enabled, report gated by PROD-028). Countries: keep Super Admin phase open until PROD-028 is resolved, or ship Countries without the report view and track the report separately.

## 6. Suggested closing sequence

1. Fix the drift in section 4 (documentation only).
2. Record decisions 1–3.
3. Run S4-A6: one browser pass per destination in section 2 against the frozen web-next source, with the existing full Angular gate.
4. Close S4-A6 with the release items in section 3 listed as explicit release gates, not as phase blockers, unless decision 3 says otherwise.

## 7. Outcome 2026-11-12 (D44)

- Countries: production route `/super-admin/geography/countries` with `countryRouteGuard` (`super_admin` + `Countries:View`, denial → `/home`), Global Geography sidebar entry, `/dev/countries` kept as a development redirect, Countries browser scripts moved to the canonical route.
- Documentation: section 4 drift fixed in PLAN_REGISTRY, RESUME, SUPER_ADMIN_PARITY, PLAN §0, the S3-A8 and S4-A6 contracts and PROD-028; D44 records the route, web-next retirement, the kept dashboard deviation and the pending mobile question.
- Verification: full `npm run check` 199 files/1056 tests, architecture, catalog, types and build pass; initial bundle 588.39 kB equals the same-run baseline. Production build in intercepted Chromium: sidebar navigation, deep link and denial without the grant, each in EN and AR (6 cases). Local runs used the registry `xlsx@0.18.5` in place of the SheetJS CDN tarball, which the sandbox could not download; no package file was changed in the repository.
- Found during verification: `verify-countries-screen-browser.mjs` and `verify-view-preference-browser.mjs` fail on the unchanged baseline too, because they still open the removed dashboard `open-data` shortcut or an older sidebar layout. They need refreshing as part of the S4-A6 browser audit.
- Still open: S4-A6 per-destination browser audit; release gates in section 3; decisions 2 (Super Admin on mobile) and the Hangfire/Swagger hosted check.

## 8. S4-A6 browser audit — 2026-11-12

Environment: Angular dev server and production build in this sandbox, bundled Chromium (the scripts' `channel: 'chrome'` removed for the run only), intercepted API fixtures, `ANGULAR_API_ORIGIN` set to the host target. No hosted API call and no business write.

| Destination | Script | Result |
| --- | --- | --- |
| Home / dashboard | verify-home-browser, verify-dashboard-responsive-browser | Pass |
| Shell and navigation | verify-shell-browser | Pass |
| Global Geography sidebar | verify-global-geography-navigation | Pass after update (Tenant Management is a direct Basic Data entry; Countries route checked) |
| Tenant management | verify-tenant-management-browser | **Fail ar/dark/320**: Entitlements tab sits 3.3 px outside its tablist (reproduced twice; ar/light/320 passes). Product finding F-01. |
| Tenant management failures | verify-tenant-management-failures-browser | Pass after update (create continues to `/tenants/:id/edit?tab=administrators`) |
| Tenant administrators | verify-tenant-admins-browser, -failures | Pass |
| Countries | verify-countries-browser | Pass |
| Countries | verify-countries-screen-browser | Partly updated (dashboard button navigation, compact title 12 px at 390); still fails a later geometry assertion near line 1227 (56 vs 80). Script finding S-01. |
| Countries actions | verify-country-actions-browser | Partly updated (dashboard button, search toggle); still fails waiting for the edit action of archived row 13 near line 455. Script finding S-02. |
| States, Districts | verify-states-browser, verify-districts-browser | Pass |
| States, Districts failures | verify-states-failures-browser, verify-districts-failures-browser | Pass after update (file input and submit moved to the page header) |
| System audit trail | verify-system-audit-browser, -failures, -layout | Pass |
| System error logs | verify-system-error-logs-browser | Pass after update (Error log settings now under Settings; viewport label format) |
| Error logs failures, settings, report | verify-error-log-failures-browser, verify-error-log-settings-browser, verify-system-error-log-report-browser | Pass |
| Language and translation | verify-language-translation-browser | Pass |
| Health, API docs, Hangfire | verify-operational-tools-browser | Pass |
| Profile and password | verify-account-profile-browser | Pass |
| View preference across screens | verify-view-preference-browser | Pass after update (Basic Data group expanded first) |
| All-filtered export, log consistency | verify-collection-export-browser, verify-system-log-consistency-browser | Not run: need the .NET fixture servers on ports 7358/7359 |

Totals: 26 scripts run; 23 pass (6 of them after updates), 3 fail (F-01, S-01, S-02); 2 not runnable here. `verify-pdf-viewer-browser` was updated for the dashboard button but not run. Unit gate: 199 files / 1057 tests pass (one load-induced timeout cleared on rerun); build 588.39 kB initial, unchanged.

Remaining for S4-A6 closure: fix F-01, finish S-01 and S-02, run the two .NET-fixture scripts and the live/hosted read scripts on the developer machine.

Update 2026-11-12 (later): F-01 fixed in the shared `ContentTabs` (the selected tab is scrolled fully into an overflowing strip with an instant, ancestor-free scroll); `verify-tenant-management-browser` passes all 20 cases and the tab-using regressions (tenant admins, language translation, account profile, error log settings, tenant failures) pass. S-01 and S-02 are updated to the current design (compact 12px collection title and 56px page-size control under 26rem, two-row structured toolbar, record count centred in its own column since 2026-11-11, responsive row-command menu below 600px) and both scripts pass. Remaining: the two .NET-fixture scripts and the live/hosted reads on the developer machine.

## 9. S4-A6 closure pass — 2026-12-18 (D52)

- **Quality gate (`web-angular` `npm run check`):** exited `0` — Prettier check clean, ESLint `0` warnings, `test:config` `4/4`, tokens/fonts/catalog clean, `check:architecture` `34/34`, `type-check` clean, Vitest `207` files / `1,087` tests passed, production build initial `588.69 kB` (`151.34 kB` estimated transfer; `RISK-020` retained).
- **Browser audit (`https://localhost:4220`, `ANGULAR_API_ORIGIN=https://shabanhrms.runasp.net`, synthetic intercepted fixtures, no hosted writes):** `17/17` Super Admin scripts passed (`verify-home-browser`, `verify-shell-browser` — `24` cases after removing the hardcoded 3-button sidebar expectation, `verify-global-geography-navigation --smoke`, `verify-countries-browser --smoke`, `verify-countries-screen-browser --smoke`, `verify-country-actions-browser --smoke` — `8` cases after switching compact `<600px` heading check to `[data-testid="workspace-page-title"]` per D49, `verify-states-browser --smoke`, `verify-districts-browser --smoke`, `verify-tenant-management-browser --smoke`, `verify-tenant-admins-browser --smoke`, `verify-system-audit-browser --smoke`, `verify-system-error-logs-browser --smoke`, `verify-error-log-settings-browser --smoke`, `verify-language-translation-browser --smoke`, `verify-operational-tools-browser --smoke`, `verify-account-profile-browser --smoke`, `verify-view-preference-browser --smoke`).
- **Retained `.NET`-loopback receipts (not re-hosted in this pass):** `verify-collection-export-browser.mjs` (`7358`: `angular-collection-export/verification/verification-2026-11-07.json`, `312` parsed files / `12` matrices) and `verify-system-log-consistency-browser.mjs` (`7359`: `angular-system-log-collection-consistency/verification/acceptance-2026-11-06.json`, `16` actual `.NET` cases), backed by current API `Reporting.Tests` (`267/267`) and `BuildingBlocks.Tests` (`42/42`).
- **Open release gates (unchanged):** `PROD-028`, `PROD-030`, `PROD-031`, `PROD-032`, `FOLLOW-032`, `PROD-019`, `RISK-020`, plus hosted Hangfire/Swagger CSP/cookie frame proof.

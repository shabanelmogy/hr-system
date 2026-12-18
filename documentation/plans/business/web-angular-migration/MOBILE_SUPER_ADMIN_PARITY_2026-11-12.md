# Super Admin mobile parity with Angular — 2026-11-12

Requester 2026-11-12: mobile-react must match web-angular exactly; confirm the same pages exist. Recorded as D45.

Snapshot: `main` at `be788df` plus the 2026-11-12 changes. Method: route and source inspection of `mobile-react/app/(main)/**` and `mobile-react/src/**` against the Angular routes in `web-angular/src/app/composition/authenticated-routes/authenticated-routes.ts`.

Corrections to the first version of this document (same day): mobile already had the Super Admin screens (`src/platform/**`); the Language and translation editor and Error log settings are tabs of mobile Settings (`src/platform/navigation/SettingsTabs.tsx`); and mobile lists refresh through the central realtime query registry (`src/platform/realtime/application/realtime-query-registry.ts`). Slices M1, M4 and M5 were therefore not gaps.

## 1. Page existence and capability

| # | Angular destination | Mobile route | Status |
| --- | --- | --- | --- |
| 1 | Dashboard | `super-admin-dashboard` | Implemented; Global Geography shortcut on both clients. |
| 2 | Tenant management (list, full-page create, edit) | `tenant-management` | Implemented. Full-screen `AppForm` with `AppFormTabs` (identity, subscription, entitlements, administrators) since 2026-11-12; P-003 is `Implemented` on mobile. Export added 2026-11-12. |
| 3 | Tenant administrators | `tenant-admin-management` | Implemented (standalone, as Angular's standalone route). Export added 2026-11-12. |
| 4–6 | Countries, States, Districts | `basic-data/geographical-information/*` | Implemented with table, cards, chart, report, import, lifecycle and realtime refresh. Export added 2026-11-12. |
| 7 | System audit trail | `system-audit-trail` | Implemented. Export added 2026-11-12 (cursor pages). |
| 8 | System error logs | `system-error-logs` | Implemented with XLSX export and managed report. |
| 9 | Error log settings | Settings tab and `error-log-settings` | Implemented. |
| 10 | Settings (System + Appearance) | `(tabs)/settings` | Implemented as tabs (system texts, error log settings, device preferences). |
| 11 | Language and translation | Settings → System UI texts tab (`system-ui-texts` redirects there) | Implemented: source, base/target language, status, search, server paging 10/25/50/100, revisioned edit and reset. Placement differs (Settings tab instead of a separate Administration entry). |
| 12–14 | Health, API endpoints, Hangfire | `advanced-tools/*` | Implemented. |
| 15–16 | Profile, change password | `profile` | Implemented. |
| 17 | Global Crystal templates | — | `Excluded` — web-only by requester decision (D48). |

Result: every Angular Super Admin destination has a mobile page; the Global Crystal template manager is the one recorded web-only exception (D48).

## 2. Slices

| Slice | Status |
| --- | --- |
| M1 Language and translation | Not a gap (Settings tab). |
| M2 All-filtered Excel/CSV export | **Done 2026-11-12.** `src/platform/reporting` `CollectionExportAction` (domain rules, cursor and page collectors, `global-data-exports` adapter, share sheet) on Countries, States, Districts, Tenants, Tenant administrators and Audit trail; `GlobalDataExports:Export` with `super_admin`. Mobile `npm run check` gates pass (615 tests); contract matrix and UI catalog regenerated (catalog 7547 keys — deploy the API catalog with the mobile build). |
| M3 Administrators tab in the Tenant editor | **Done 2026-11-12** (requester chose web parity). Same four sections as Angular; first invalid section selected and badged; Administrators tab shows the saved Tenant's scoped administrators workspace (list, counts, export, new account preselects the Tenant), hides Save, and shows a save-first state for a new Tenant; create continues on the Administrators tab. The route composes the tab to avoid a Tenants ↔ Tenant administrators cycle. SCREEN_PATTERN_CATALOG P-003 and MOBILE_FEATURE_GUIDE updated. Mobile gates pass (617 tests). |
| M4 Settings System tab | Not a gap. |
| M5 Geography realtime | Not a gap. |
| M6 Global Crystal template manager | **Excluded 2026-11-12** (requester): stays web-only as an exception to the client-parity rule. Mobile keeps rendering published managed reports inside feature screens. |

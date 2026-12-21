# Fiscal Years Review Artifacts

## Metadata

| Field | Value |
| --- | --- |
| Feature | `fiscal-years` |
| API route | `/api/v1/fiscal-years` |
| Web route | `/finance/ledger-setup/fiscal-years` |
| Mobile route | `/finance/ledger-setup/fiscal-years` |
| Review owner | `ERP System implementation team` |
| Review date | `2026-12-20` (Step 01 revalidation) |
| Implementation request | `documentation/modules/accounting/features/fiscal-years/fiscal-years-request.md` |
| Required-file manifest | `documentation/modules/accounting/features/fiscal-years/required-files.json` |
| Operating mode | `new feature` |
| Documentation state | `Final; canonical profiles and generated phases registered` |
| Applied reference | `countries`; ownership, pattern meaning, and optional views deliberately differ |
| Import decision | `Excluded on Web and Mobile` |
| Import platforms | `No platform exposes Import in this feature` |
| Import format | `N/A; no parser or transport is planned for Fiscal Years` |
| Reporting decision | `Required` |
| Reporting engine | `Managed Crystal catalog/render using the Accounting-owned fiscalyears dataset` |
| Vertical gate | `Step 01 Active — API → Web → Mobile → detailed manual scenario → explicit user acceptance → documentation; not Verified yet` |
| UI pattern | `P-001 Server-managed Grid/CRUD for management; P-008 Global Scoped Context Selector for the working year; P-003 tabs intentionally not applied` |

## Step 01 revalidation — 2026-12-20

### W-09 shared form and preview

**Corrected verification scope, 2026-12-20.** The first browser test used
the local API. The main Angular 4210 session with the hosted demo API reproduced
503 `CrystalReport.SourceUnavailable` for version 1. The identical RPT was
validated and published as version 2 through the hosted manager. The same
Company 1 grants were preserved. Chrome downloaded both three-page PDFs from
4210 using the hosted API. Code FY-2026 yielded one page. The local API was
also verified again with version 2. Separate role and company acceptance remains open.

The [Report Manager ledger](../../../reporting/features/crystal-report-manager/crystal-report-manager-evidence.md)
records the reviewed components, files, matching reference sizes and failure fixtures.

| Area | Result |
| --- | --- |
| Functional | The Company 1 demo account received HTTP 200 for the published three-page report and downloaded both PDFs using the Angular header. Controlled responses covered Enter, hide/show, retry with applied filters, reset and denial. Unit tests also covered pending actions, company changes and failed then empty catalogs. |
| Visual | The shared selector wraps the full English title. Arabic lays out the sidebar on the right. The Code field retains LTR entry. Two languages, two themes and seven viewport sizes were checked against Address Types. Countries provided the global form reference. |
| Accessibility | The named selector opened and closed by keyboard. Tab reached both form actions and document Retry in the short layout. Screen reader, browser zoom and physical device checks remain Not verified. |
| Remaining scope | FOLLOW-038 retains separate company, role, device and deployment checks. No database, permission, API, Next.js or Mobile change in this review. |

### W-09 view binding preflight

The requested copy and SQL view extend the existing Step 01 fiscalyears
integration. The demo global Countries report belongs to a separate catalog.
Its template and global ViewName cannot authorize tenant fiscal data. Accounting
owns the prepared view and trusted session filters. Reporting continues to
push the bounded ReportData table to Crystal through the existing port.

| Rule | Edge and verification | Impact |
| --- | --- | --- |
| Read one row per active period, including a year with no matching period | Join on tenant, company and year. Keep period deletion in the left join. Verify against the pre-change SQL and XML sample. | Schema-bound Accounting view and a keyless EF read model. No write endpoint or report-grant change. |
| No scope from report parameters | Apply both named scope filters through the existing ICompanyScoped convention. Exercise same code in independent companies and tenants and missing scope. | Only the existing 16 report columns leave Accounting. No SQL credentials for Crystal. |
| Preserve source templates | Operate on a separate working copy. Require native inspection and a matching fiscal contract before publication. | No changes to global templates, permissions, published versions, Web or Mobile screens. |

### W-09 reporting relationship and impact review

Accounting core GL Step 01 uses the existing tenant Crystal pipeline. The
Accounting read port owns company-scoped DateOnly values. Reporting owns
their transport as ReportData. The XML readback of the demo's 2027-04-30
period end returned 01:00 on the Egypt time zone despite midnight input.

| Rule | Edge and validation | Impact |
| --- | --- | --- |
| A fiscal boundary is a calendar date | Reproduce the local daylight-saving transition and read XML with the runtime's ReadSchema mode. Keep midnight and omit time-zone offsets for all four dates. | Correct only the fiscal provider. No change to instant timestamps in other reports, column names, types, nullability or endpoint. |
| Use the authorized company and existing report grant checks | Reject company and tenant filter keys. Exclude archived rows. Compare distinct company year IDs with SQL. | Read only. No schema, role, grant, template, publication, audit or client mutation. |

### Revision 13 native report and managed publication checks

The Accounting provider now reads the schema-bound `acc.vw_FiscalYears` view
through the existing company-scoped read port. Migration
`20261220140459_AddFiscalYearsReportView` was applied to the demo database.
The Reporting, Accounting and integration suites passed with 267, 90 and 196
tests respectively. The isolated harness returned 96 QA periods across
companies and tenants with the exact 16-column contract and offset-free dates.

A separate copy of the historical template was rebuilt as `FiscalYears.rpt`.
It contains one `ReportData` table with the 16 ordered fields, no saved data,
SQL expressions or subreports, and the discrete `Language` parameter. The
contract inspector returned `Valid` and the source hash was matched before
publication. Crystal runtime health returned `Healthy`. The manager created
and published version 1 for `fiscalyears`, the tenant catalog returned it, and
the Angular report view received HTTP 200. The admin rendered Arabic and
English PDFs for the full company data. The existing `admin` role in Company 1
now has the report `Run` grant, saved through the manager API. The FY-FULL
fixture has no Company 1 membership. Companies 4 and 5 require separate grants. A
temporary unconfirmed runner was archived and its temporary role disabled.

The legacy local designer's PDF exporter displayed Arabic in the wrong
character order. Crystal runtime PDF output and Microsoft Print to PDF output
displayed joined Arabic correctly. The runtime-generated company PDFs contain
three pages for the three grouped QA years in company A. Production-host
publication, role/company grants, native device rendering and the UI review
acceptance pass remain in FOLLOW-038.

Before publication the local API returned 200 for supported entities including fiscalyears.
Both the published catalog and management search returned 200 with zero
rows. SQL confirmed zero tenant CrystalReports and CrystalReportVersions.
Deployment discovery returned 503 with RuntimeEnabled false. There was no
fiscal RPT in the project report locations. No publication or grants changed.
After restarting only the local demo API with the corrected build, FY-FULL
opened Report separately in companies 4 and 5. Each returned an empty 200
catalog and English feedback. FY-VIEW had no Report command and received
403 from catalog and render. The admin session in company 1 showed the Arabic
empty state. The denied render used a placeholder ID to verify the coarse
permission check before lookup. No per-report ACL can be proven this way.
The Reporting suite passed 267 tests, Accounting 88 and architecture 75.

The local `.codex-tmp/fy-accept-1220/report-81/ReportCheck.csproj` harness
loaded the built Accounting source and Reporting provider, using the demo
SQL connection and separate test actor scopes. It read the emitted XML with
the same DataSet.ReadXml ReadSchema mode as the runtime. Company 4 returned
48 rows for years 5, 6, 11 and 12. Company 5 returned 24 for 7 and 8.
Company 6 in the separate tenant returned 24 for 9 and 10. All periods ran
from 1 through 12 with exact month boundaries, including 2027-04-30 at
00:00. The 16 column names, types and nullability matched the exported XSD.
Exact Code, NameAr and NameEn matched one year each. A foreign code and
archived draft returned no rows. CompanyId and TenantId were unsupported.

The contract has no IsCurrent, company branding or print-user fields.
Status, date and frequency are output values, not approved input filters.
The review preserved the contract and exported the schema with
`api/scripts/Export-ManagedCrystalReportSchema.ps1 -EntityKey fiscalyears`.
The local design kit includes a 12-row QA-2026 sample, XSD, Arabic setup
notes and provider results. This test exercises the data boundary only.
An actual PDF, template inspection and role-specific Run checks still need
the runtime and a template under FOLLOW-038.

### Short landscape review before the correction

At 820×415, the initial Grid with filters closed cut through the bottom of
the record controls. The footer was reachable by scrolling, but the body
reserved 180px even when the footer needed part of that space. This was
measured against both the collection shell and outer scrolling viewport.
Baseline capture is retained separately as `baseline-820-footer.png`.
Reviewed the Fiscal Years and Address Types templates listed below and
`web-angular/src/app/modules/reference-data/geographical-information/countries/pages/countries-read-page/countries-read-page.html`.
All use the existing MyDataGrid record navigation. Under
`web-angular/src/app/shared/ui/collections/` the reviewed owners were
`my-data-grid/my-data-grid.html`, `collection-frame/collection-frame.html`,
`collection-frame/collection-frame.scss`, `collection-footer/collection-footer.html`
and `collection-footer/collection-footer.scss`. The fix belongs to the
frame's flex sizing. Preserve the single record group, count and page-size
OptionSelect. PrimeNG MCP was unavailable. No PrimeNG API change is needed.
The second consumer in `web-angular/scripts/verify-system-audit-layout-browser.mjs`
also reproduced a 0.1875px clipped footer after selecting one row at 844×390.
The existing `collection-frame/collection-frame.ts` observer supplied 85.2px
for a 213px shell to `layout/scroll-viewport/scroll-viewport.html`. Use a
whole-pixel cap and retain the assertion of full footer intersection.

### Revision 11 results

Before correcting Cards sorting, reviewed the Countries consumer above and
`web-angular/src/app/shared/ui/controls/sort-direction-button/sort-direction-button.ts`.
Its output cycles asc, desc and null. Fiscal Years requires a direction,
so mapping null back to desc stalled the button and issued no new request.
The existing control is retained and its null transition maps to asc in
this two-direction consumer.
The authenticated Cards retest matched all four displayed codes against
each server response. Start date, NameAr and NameEn yielded exactly reverse
orders for ascending versus descending in both UI languages. The regression
test also requires the page number to reset while the chosen field is retained.

Reproduced a stale working-year header with no fiscal realtime subscription.
After connecting the shell, one of two events still missed its browser when
a second Hangfire server sharing the demo database ran the job. The updated
API publishes locally after commit and leaves notifications and fallback to
the job. See PROD-036 for the distinct multi-instance deployment check.

| Surface | Functional | Visual | Accessibility |
| --- | --- | --- | --- |
| Header and company scope | Three separate authenticated browser contexts. FY-SETCURRENT changed A from 6 to 5 and back. FY-VIEW saw two WebSocket events and four additional GETs. FY-FULL in B saw zero events and stayed at four GETs. FY-DENIED returned to Apps without token negotiation. A forced socket loss and temporary suppression of token renewal missed a change, then two new GETs recovered it after reconnect. | Header and Current badge followed both changes without page reload. Navigation open and closed at desktop. | Full header tab order not verified. |
| Concurrent edit, View and feedback | The read-only detail refreshed while the open editor kept its unsaved name. Stale Save returned 409 and reloaded. A simultaneous PUT and DELETE using one version yielded one PUT winner and a 409 for DELETE. | View, draft, conflict and empty captures retained. Loading and retry permutations not verified. | Keyboard Escape closed detail. Full editor and screen reader journey not verified. |
| Filters and commands | Real FY-VIEW data. Contains on Arabic name, Equals on English name, Starts with and Equals on lower-case code each returned FY-UI-2028. Active Draft returned none, archived Draft returned only FYD-QA-2030. Reset restored four active rows. Real row View, Grid and Cards exercised in both languages. | EN light and AR dark at 1440×900, 850×700, 820×415 and 390×780. Additional EN dark and AR light filters at desktop. Narrow tables scroll horizontally. Expanded filters and short dialogs require inner scrolling. | Enter, Tab, arrows, Home and Escape exercised on targeted controls. The verifier waits for listbox animation before typing. |
| Fiscal record navigation | Browser-only interception of the list GET provided 23 rows. Real authentication and context. First, 10→11, 11→10, last, previous and first verified with enabled and disabled boundaries. At 390px, page size changed to five and Cards reached the last record. No bulk selection or cursor contract on this feature. | 40 geometry snapshots. Seven elements checked for clipping ancestors, text bounds, overlaps and outer overflow. The four sizes above plus 1152×720 and 720×450, equivalent layouts for 125% and 200% of 1440×900. Actual browser zoom not verified. | Navigation used focused buttons with Enter. Page size used keyboard selection. |
| Other shared consumers | Built-fixture Audit and Countries, including cursor, detail and selection checks. No selection, one and page selection verified. | 20 Audit layout cases across both languages, both themes and five sizes, including 844×390. Eight more 390×740 and 844×390 runs omitted the cursor total and checked that no denominator appeared. With filters expanded the footer may scroll out of view while focusing criteria. Full intersection was asserted after scrolling to the footer. | Focused criteria, reachable first row and a single record-control group checked. |

Evidence directory `.codex-tmp/fy-accept-1220/` contains local Playwright
drivers `run-rt-{final,race,reconnect,compact,criteria,paging,sort}.ps1` and the
capture archive `Fiscal-Years-Realtime-20261220.zip`. No additional years
were inserted. SQL showed A and B at QA-2027 without FY-VIEW or FY-FULL
overrides. Company 1 kept FY-2027. The read-only tenant kept 9 and personal
10. Draft 13 was archived again as Archived permissions draft.

The parallel .NET run had three integration failures. The serial solution
rerun passed 1,401 including 88 Accounting, with three opt-in browser skips.
Angular passed 41 tests in six suites, scoped format, lint, architecture,
type-check and production build with budget warnings. `npm run check:format`
and `npm run check` still report 429 other files (FOLLOW-037).
`node scripts/verify-system-audit-layout-browser.mjs` and
`node scripts/verify-system-audit-browser.mjs --compact` passed using built
assets. The extra unknown-total run used an isolated copy of the layout
driver. Device, live published PDF and cross-company report remain open.

### Dedicated permission and company run

The following round extends the initial demo run below. The test identities
use the baseline system user membership and one tenant role per identity.
The existing demo tenant, company 1 and original identities were retained.
No schema change or external notification was required.

| Check | Observed evidence |
| --- | --- |
| Functional, Angular | FY-FULL created FY-UI-2028 (11) via authenticated API. Each of the eight scoped users saw View and only the applicable action on the target Grid row. Each confirmed the action in the real dialog. Archive returned 204. Restore, Open, SetCurrent, BeginClosing, Close, Lock and Reopen returned 200. |
| SQL after each action | CreatedById, DeletedById on archive, and UpdatedById on subsequent changes resolved to the executing identity. Twelve distinct period sequences stayed Draft during archive and restore, Open through Closing, then Closed, Locked and Open. The company default was restored after the audit reads. |
| Functional, API | Both modes of Test-FiscalYearDemo.ps1 passed. The write run retained FY-API-2029 (12) Open. Each restricted actor was denied the other nine financial actions with 403. View received ten 403s and the expired subscription received ten 423s. Row versions stayed unchanged. The denied identity could not read list, detail, lookup or context or change its preference. |
| Stale and invalid targets | Seven old-version attempts from Restore through Reopen returned 409 with identical before/after snapshots, including SetCurrent. In a separate round FY-SETCURRENT received 409 on a non-current Draft, Closing, Closed and Locked target. FYD-QA-2030 (13) was archived and year 12 was reopened. |
| Isolation | The API verified opposite defaults and overrides in A and B, including returning to each. A foreign ID returned 404 on detail and SetCurrent and 400 on preference update. List, lookup and context excluded foreign IDs even with an extra company query parameter. Angular switched A→B→A→B with personal years 2028 and 2026. Changing A's Current kept FY-FULL on 2028 while FY-VIEW followed the default. |
| Read and admin surfaces | FY-VIEW and FY-READONLY used Grid, read-only detail, Cards and the personal selector across reload. FY-DENIED returned to Apps. The role screen showed all eleven distinct English and Arabic actions. Only View and Set company current were checked for FY-SETCURRENT. |
| Final database | Company 1 retained FY-2027. A and B returned to QA-2027 with no FY-FULL or FY-VIEW override. The read-only tenant kept QA-2026 with QA-2027 selected. An early cleanup reused a stale browser CSRF token after a switch. The preference was restored in a fresh session and the browser check repeated with a renewed token. |

**Shared UI review.** Before editing, the reviewed consumers were
`web-angular/src/app/modules/accounting/ledger-setup/pages/fiscal-years-page/fiscal-years-page.html`
and `web-angular/src/app/modules/reference-data/geographical-information/address-types/pages/address-types-page/address-types-page.html`.
Both use MyDataGrid. Shared owners under `web-angular/src/app/shared/ui/` are
`collections/my-data-grid/my-data-grid.html`, `collections/collection-frame/collection-frame.html`,
`controls/option-select/option-select.scss` and `layout/scroll-viewport/scroll-viewport.scss`.
PrimeNG MCP was unavailable. Angular 22.2.3 used the installed controls unchanged.
The existing label starts 0.5rem above the select. The scrolling ancestor cut
8px from the first row at desktop and 2px in short landscape. CollectionFrame
now reserves that space for non-adaptive field/operator searches.

| Surface | Functional | Visual | Accessibility |
| --- | --- | --- | --- |
| Header, company and year selectors | Switch and reload verified | Desktop selections inspected | Full keyboard and zoom not verified |
| Search and criteria | Archived filter and restore verified | EN/AR, 1440×900, 850×700, 390×780 and 820×415 measured on both consumers. Visible labels cleared their clipping ancestors. Short panels require internal scrolling. | Accessible names matched both labels. Adaptive Address Types intentionally uses screen-reader-only labels at 390. |
| Grid, Cards, row actions and dialogs | Target row, confirmation, read-only detail and Cards verified | Desktop screenshots inspected. Narrow grids retain horizontal scrolling. | Action names checked. Full keyboard journey not verified. |
| Feedback, selection and pagination | Existing feedback evidence below. No bulk selection in the exercise. | Full selection, footer and zoom matrix not verified | Full keyboard and paging matrix not verified |

Local captures are in `.codex-tmp/fy-accept-1220/Fiscal-Years-Permissions-20261220.zip`.
The isolated API test output must sit below the API solution for source discovery.
The rerun under api/obj passed 1,399 tests, including 86 Accounting, with three
opt-in skips. The fixture utility built without errors. Angular lint, architecture,
type checks, nine focused tests and production build passed. Existing style
budget warnings remain. Both formatting and the full check identify 429 unrelated
files under FOLLOW-037. No native device or published report was verified.

Before editing the Angular preview, the English 390px capture showed
`Per...` inside a period card even though the outer dialog fit. The existing
shared owners are `web-angular/src/app/shared/ui/dialogs/dialog-panel/dialog-panel.ts`
and `web-angular/src/app/shared/ui/feedback/status-badge/status-badge.ts`.
The reviewed consumer is `web-angular/src/app/modules/accounting/ledger-setup/components/posting-profile-editor/posting-profile-editor.html`.
Both shared components remain in place. The fiscal editor owns only the
generated period layout and the clipping rule. No shared control change is needed.

Editor safety review before changes: `web-angular/src/app/shared/data/unsaved-changes.ts`,
`shared/data/unsaved-navigation.ts`, `shared/ui/dialogs/unsaved-confirmation-host/unsaved-confirmation-host.html`,
`shared/ui/forms/fields/text-field/text-field.ts` and `shared/ui/forms/fields/date-field/date-field.ts`
provide the shared consent, navigation, errors and focus contracts. Reviewed
`modules/reference-data/geographical-information/countries/state/country-editor-state.ts`
and `components/country-editor/country-editor.html` in that same Countries folder
for draft registration and the development-only shared action button. The current
fiscal editor closed directly and accepted any nonblank code on the first step.

The subsequent Stay test exposed a separate shared defect. PrimeNG 22.1.4
`Dialog.close` sets its public visible model to false before the owner can
confirm. The shared DialogPanel must preserve the owner's open state while it
decides. Reviewed the same panel in
`web-angular/src/app/modules/crm/appointments/components/appointment-editor/appointment-editor.html`.
PrimeNG MCP was unavailable. Checked the installed source, [Dialog binding](https://primeng.org/dialog)
and [Angular model change events](https://angular.dev/guide/components/inputs#implicit-change-events).

### Report integration review before the live correction

W-09 reproduced HTTP 400 `CrystalReport.RenderUnsupported` from the global
catalog for `fiscalyears` (correlation `8bef0b1fabe73ab8834e8f5773428ffc`).
The same authenticated session received HTTP 200 and an empty array from the
tenant catalog. The existing owner is
`web-angular/src/app/modules/reporting/tenant-reports/components/tenant-report-view/tenant-report-view.ts`
and its colocated template. The reviewed consumer is
`web-angular/src/app/modules/reference-data/geographical-information/address-types/pages/address-types-page/address-types-page.ts`
and its template. Reuse that report view, module check, catalog refresh and
header actions. AccountingCrystalReportProviders.cs approves Code, NameAr and
NameEn. No new report widget or shared control is needed.

The live empty catalog exposed a shared state-order defect. In
`web-angular/src/app/modules/reporting/tenant-reports/components/tenant-report-view/tenant-report-view.html`
an idle PDF read uses the same loading state as a pending request. It masked
the catalog's empty and error branches. The reviewed shared feedback owner is
`web-angular/src/app/shared/ui/feedback/feedback-state/feedback-state.html`.
Evaluate document state only after a nonempty catalog, preserving the existing
retry actions and the Address Types consumer.

Before the W-03 card fix, the live capture showed a single localized name
and period count without frequency. Reuse
`web-angular/src/app/shared/ui/collections/card-list/card-list.ts` and
`shared/ui/feedback/status-badge/status-badge.ts` with the Address Types
card slots reviewed above. Only the fiscal card's projected data changes.

### Authenticated demo run — 2026-12-20

This run supersedes the initial environment assessment below. The requester
confirmed that the data was experimental. The local API on 7037 and a separate
Angular client on 4211 used genuine browser sessions and the configured SQL
database. The existing server on 4210 stayed in place. No deployment, migration,
permission, subscription or company configuration changes were made.

| Scope | Observed outcome |
| --- | --- |
| Create and period identity | Angular created FYD-20122601 (ID 3) with HTTP 201. July 1, 2028 through June 30, 2029 was read-only at the end. PUT and reload retained the same IDs across 12 → 4 → 12. |
| Validation and search | Impossible dates, invalid code and short/extended durations returned 400. Duplicate, archived duplicate and overlap returned 409. No extra year was persisted. Search covered both names and case-insensitive code, contains/equals/startsWith, lifecycle, archive status and ascending/descending start and names. |
| Concurrency | Stale update and archive returned 409 ConcurrencyConflict. In a second run the Mobile data source wrote the winning bilingual change. Angular showed the conflict, closed its stale dialog and fetched the winning value. |
| Lifecycle | FYL-20122601 (ID 4) was opened, made Current, moved through Closing, Closed, Locked and reopened. The 12 periods stayed Open during Closing, then became Closed, Locked and Open. Invalid Close and Open-year edit were rejected. Only one year was Current at each read. |
| Personal context | Real two-tab selection persisted across reload. Archived selection returned 400. Company Current and personal selection ended on FY-2027 (ID 2) without an override. |
| Authorization | Demo admin had all eleven FiscalYears grants. Demo user had none. Direct Web navigation returned to Apps. List, detail, lookup, context, create and context update returned 403. Only one active demo company was available. No existing role was changed. |
| Reporting | Tenant catalog and retry returned 200 with no published template. Verified the translated empty state in EN/AR at 1440 and 390. The Address Types consumer also showed the correct empty message. A shared test covers catalog error → empty without a render call. No PDF was produced. |
| Visual and accessibility | EN/AR cards now display both distinct names, dates, frequency, count and status. No measured name overflow at 390. Inspected list, editor, dialog and feedback captures. The compact grid requires horizontal scrolling for long names. Keyboard, zoom and full pagination acceptance remain open. |
| Mobile | Existing Mobile remote source and Zod validators exercised real list, detail, lookup, context/reset, restore, update and archive through a Node adapter using browser authentication. No native runtime, device or offline acceptance is implied. |
| Cleanup | API archive confirmed on ID 3 with 4 active sequences and 8 archived. ID 4 is intentionally Open through June 30, 2030. Final SQL showed 12 distinct sequences per year and no invalid test row. Test hosts stopped. |

An authentication rate limit interrupted the first lifecycle run. It resumed
from the persisted Closing state after the window elapsed, with session CSRF
reuse and no limiter changes. The host request log recorded 500 before the
exception handler mapped validation and concurrency errors. The observed
client statuses were 400 and 409. Follow up on logging under FOLLOW-039.
The final Angular gate included 21 focused tests, production build, four
browser cases, lint, architecture, type checks and scoped formatting.
Full formatting still flags 429 other files. The detailed case ledger is in
`manual-acceptance/FISCAL-YEARS-STEP-01.md` section 12 of the Accounting plan.
Local evidence contains 45 selected screenshots in
`.codex-tmp/fy-accept-1220/Fiscal-Years-Acceptance-20261220.zip`.
FOLLOW-038 owns the remaining integrated checks. Step 01 remains active.

### Initial automated results before the authenticated run

- D-054 resolves DEC-036 for every year including the first. A July 2027 start
  ends June 30, 2028. February 29, 2024 ends February 27, 2025 under the existing
  clamped anniversary rule. Invalid dates no longer roll forward on Mobile.
  Both clients preserve calendar years below 100 and reject a year whose
  anniversary cannot be represented. The API guards the same limit.
- Changing a persisted draft from 12 periods to 4 previously broke the
  required tenant/company/year relationship and triggered the tenant guard.
  The handler regression now archives eight surplus periods in place and
  restores the same twelve identities when switching back. EF InMemory with
  cleared tracking proves the handler behavior. A live SQL write remains open.
- Release .NET solution passed 1,399 tests including 86 Accounting tests.
  Three opt-in browser integration cases were skipped. A prior Platform
  MessageLog failure passed on rerun. Development SQL read-only checks found
  two active years with correct durations and counts, six unique indexes,
  the three-column parent foreign key and two fiscal-year migrations.
  No pending Accounting model changes. No new migration or data changes.
- Angular passed 18 focused tests plus two shared dialog tests. Mobile passed
  29 tests across eight suites. Mobile type checking, lint and architecture
  passed. The full Mobile check stops on six COA contract entries (FOLLOW-036).
  Angular repository formatting blocks the full check (FOLLOW-037).

### Earlier fixture browser checks

The production build, lint, architecture, type checks and scoped formatting
passed. The build retained existing size warnings. Browser runs used an
intercepted build and synthetic responses. They did not sign in to a live
company or modify a working-year preference on the server.

| Area | Evidence | Still not verified |
| --- | --- | --- |
| Functional | EN/AR at 390 and 1440 passed the list and three create steps, invalid identity, twelve-period preview, Stay and Discard. Fifteen working-year scenarios passed. Four CRM Appointments cases exercised another DialogPanel consumer. | Live writes, cross-device editing, detail, lifecycle, conflict, report and two-company isolation |
| Visual | The original 390px case failed on all twelve names and date ranges. Fresh captures show readable cards. Checked light 390/1440 and supplementary dark 390×740 and 844×650 captures. Content scrolls within the dialog. | Zoom, all navigation states, full paging matrix, real native display |
| Accessibility | Browser checked first invalid input focus, aria-invalid fields, current step and accessible dialog names. The compact dark run exercised Escape, Stay and Discard. | Complete keyboard, assistive technology and pagination acceptance |
| Create and samples | Angular create preview and bilingual development sample policy tested. Mobile schema and calendar tests passed. | Actual submission and rendered development generator on both devices |
| Edit, view, list and filter | Handler regression covers persisted edits. Angular fixtures render the list. | Authenticated edit/view, filtered collection, cards, page changes and the complete Mobile five-journey audit |

Hosted readiness returned HTTP 200. The local API was started subsequently
for the authenticated run above. D-054 does not authorize the Currency transition.

The following older evidence is historical where its Web client, date or
test baseline differs. It cannot establish current integrated acceptance.

## Requirement manifest

| ID | Requirement | Source | API | Web | Mobile | Status |
| --- | --- | --- | --- | --- | --- | --- |
| R-01 | Company-scoped Fiscal Year with generated monthly/quarterly periods | User-approved architecture and implementation request | Required | Required | Required | Frozen |
| R-02 | Non-overlapping dates and unique code within trusted company | Implementation request | Required | Mirror for UX | Mirror for UX | Frozen |
| R-03 | Draft/Open/Closing/Closed/Locked lifecycle, controlled Closed/Locked-to-Open reopen, and optimistic concurrency including archive RowVersion | Implementation request | Required | Required | Required | Frozen |
| R-04 | Finance owns the shared calendar; Workforce Planning, Payroll, Attendance reporting, and Recruitment may only consume eligible years | Cross-module ownership review | Required boundary | Finance navigation | Finance navigation | Frozen |
| R-05 | Exact server paging/search/filter/sort shared by clients | Countries reference plus implementation request | Required | Required | Required | Frozen |
| R-06 | EN/AR, RTL, responsive, accessible, permission/read-only workflows | Repository guides | Required errors | Required | Required | Frozen |
| R-07 | Post-commit notification/realtime invalidation | Repository guides | Required | Required | Required | Frozen |
| R-08 | Fiscal Year Report is available through managed Crystal; Import has no placeholder runtime | Accounting reporting contract | Required | Required | Required | Frozen |
| R-09 | Exactly one company-default Current Fiscal Year may exist; changing it is an exact audited permission | User clarification, 2026-09-27 | Required | Required management action/state | Required management action/state | Frozen |
| R-10 | Each user can switch only their own working Fiscal Year per company; missing/stale selection falls back to company Current | User clarification, 2026-09-27 | Required context endpoints/persistence | Required global Topbar selector | Required global App-header selector | Frozen |

## Platform capability decisions

| Capability | API | Web | Mobile | Data scope/contract | Reason, owner, or trigger |
| --- | --- | --- | --- | --- | --- |
| Grid/Table | Required | Required | Required | Current company, server paged | Primary management surface |
| Cards | N/A | Required | Required | Same page/query as Grid/Table | Responsive lifecycle overview |
| Detail/periods | Required | Required | Required | One Fiscal Year plus generated periods | Creation/edit/view parity |
| Chart | Excluded | Excluded | Excluded | No runtime | Fiscal Years is a calendar-management surface; no chart contract is defined |
| Report | Required | Required | Required | Company-scoped fiscalyears dataset | Accounting owns dataset and tenant Reporting permission |
| Import | Excluded | Excluded | Excluded | No runtime | No financial-calendar import workflow or transport is owned by this feature |
| Export | Excluded | Excluded | Excluded | No runtime | Reporting remains the read/output surface; no Fiscal Years export contract is defined |
| Bulk lifecycle | Excluded | Excluded | Excluded | No runtime | Critical, low-volume records require explicit review |
| Company Current | Required | Required | Required | One active marker per tenant/company | Company default; exact `FiscalYears:SetCurrent` action |
| Personal working year | Required | Required Topbar | Required App header | Trusted tenant/company/user; online authoritative | User preference only; never changes company default or another user |

## Verified current behavior before implementation

- No Fiscal Year, Fiscal Period, Workforce Plan, Workforce Budget, reservation,
  commitment, or variance aggregate exists in Domain or persistence.
- `CompanyAuditableEntity` supplies trusted tenant/company scope markers and
  `AccountingDbContext` applies tenant/company filters and ownership stamping.
- Recruitment currently contains only a budgeted boolean/justification on a
  requisition; it does not provide a financial calendar.
- Countries supplies the reviewed CQRS and multi-client lifecycle pattern but is
  global data and therefore not an ownership reference.

## Read and list contract

- UI pages are zero-based and converted once to one-based API pages.
- Page size is `1..5000`; Web defaults to 10, Mobile Table to 5 and Cards to 3.
- Search is debounced, trimmed, maximum 200, over `all/code/nameAr/nameEn` with
  the shared six operators.
- Record status is `active/archived/all`; lifecycle is
  `all/draft/open/closing/closed/locked`.
- Sort allow-list is `code/nameAr/nameEn/startDate/endDate/status/createdOn`.
- Default order is `startDate DESC, Id DESC`; every sort has an ID tie-break.
- Initial load, background fetch, error/Retry, default empty, and filtered empty
  are distinct states. Grid/Table and Cards share one authoritative page/query.

## Grid and card contract

| Field | Grid/Table | Card | Detail | Sortable | Searchable | Responsive behavior |
| --- | --- | --- | --- | --- | --- | --- |
| Code | Yes | Title | Yes | Yes | Yes | Never truncated without accessible label |
| Arabic/English name | Yes | Localized primary/secondary | Yes | Yes | Yes | Wraps and respects RTL |
| Start/End | Yes | Yes | Yes | Yes | No | Localized date pair stacks when narrow |
| Frequency | Yes | Chip | Yes | No | No | Semantic label, not numeric enum |
| Lifecycle | Yes | Chip | Yes | Yes | Filter | Theme-aware status plus text |
| Period count | Yes | Metric | Period list | No | No | Period list scrolls inside workflow |
| Archived state | Chip | Chip | Yes | No | Status filter | Lifecycle actions adapt to state |
| Current state | Badge | Badge | Yes | No | No | Text plus icon/color; Set Current is separately permission guarded |

## Detail and write contract

- Add/Edit use `Code`, bilingual names, start/end dates, and frequency.
- Create/Edit UI shows a generated period preview; users never type child JSON.
- Edit requires detail hydration and latest RowVersion; detail failure blocks save.
- Server validates a full twelve-month year, unique code, no date overlap, valid
  enum, and transition state. Clients mirror structural rules only.
- Dirty exit, busy close, first invalid-field focus, and per-field messages are
  owned by the shared form systems.
- View mode renders read-only aggregate fields and period rows/cards.
- Set Current is a separate RowVersion-backed action and never piggybacks on Edit
  or a lifecycle permission. The Current row cannot be archived.
- The Topbar/App-header selector reads one context response, shows localized
  bilingual year identity and Current status, and changes only the caller's
  per-company selection after shared dirty-state approval.

## Permission and lifecycle matrix

| State/action | View | Create | Edit | Archive | Restore | Exact lifecycle action | Set Current | Read-only |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Draft active | View/select own context | Create | Edit | Archive unless Current | N/A | Open | Exact `SetCurrent` | View + own context selection; financial mutations blocked |
| Open | View/select own context | Create | No | No | N/A | Begin closing | Exact `SetCurrent` | View + own context selection; financial mutations blocked |
| Closing | View/select own context | Create | No | No | N/A | Close | Exact `SetCurrent` | View + own context selection; financial mutations blocked |
| Closed | View/select own context | Create | No | No | N/A | Reopen to Open or Lock | Exact `SetCurrent` | View + own context selection; financial mutations blocked |
| Locked | View/select own context | Create | No | No | N/A | Reopen to Open | Exact `SetCurrent` | View + own context selection; financial mutations blocked |
| Archived Draft | View only in management history; not selectable | Create | No | Idempotent | Restore | No | No | View/history only; archived year is never selectable |

## Integration register

Required integration points are API versioning, `[TenantMember]`, trusted current
actor scope, EF configuration/DbSets/migration, validation and DI scanning,
permissions, localization, post-commit job, web/mobile route and navigation,
route access, endpoints, query keys, realtime mapping, translations, and thin
route adapters. Exact source paths are registered in the final required-file
manifest.

The context addition also requires a filtered unique Current index, a
tenant/company/user selection row, exact `SetCurrent` permission parity, Web
Topbar and Mobile App-header composition slots, dirty-state guards, and cache
invalidation of the stable Fiscal Years root after Current or personal selection
changes.

## Import decision contract

| Field | Decision/evidence |
| --- | --- |
| Decision and reason | Excluded on Web and Mobile; Fiscal Years is an authoritative calendar-management workflow and has no import requirement |
| Platforms and format | No platform or file format is supported in this release |
| Parsing ownership | N/A |
| Template and parsing | N/A |
| API transport | No endpoint in this release |
| Wire examples | N/A |
| Validation and normalization | N/A |
| Duplicate rules | N/A |
| Relationships and lookups | N/A |
| Batch and transaction | N/A |
| Retry and error artifact | N/A |
| Side effects and refresh | N/A |
| UX and localization | No reachable placeholder |
| Verification | Architecture/source tests assert no Import route, view, control, parser, or transport |

## Reporting contract

| Field | Decision/evidence |
| --- | --- |
| Decision and reason | Required for the Fiscal Years screen; it is a tenant/company report and does not belong to the global geography boundary |
| Engine | Managed Crystal catalog/render; no report endpoint is owned by `FiscalYearsController` |
| Entity/feature key | `fiscalyears` |
| Source | Accounting public reporting contract |
| Dataset/schema | Fiscal year and generated period status/date schema |
| Filters | Approved code and bilingual name filters |
| Permissions | `FiscalYears:View` plus Reporting `CrystalReports:View` |
| Localization | EN/AR report language and localized catalog names |
| Runtime/deployment | Deployment-owned compatible Fiscal Years `.rpt`; empty catalog is a localized unavailable state; Accounting supplies the dataset through its public reporting contract |
| Verification | Accounting source/provider tests plus Web/Mobile managed-report transport and screen tests |

## Findings and handoffs

| ID | Severity | Finding | Evidence | Owner | Resolution |
| --- | --- | --- | --- | --- | --- |
| F-01 | High | Financial calendar did not exist; Recruitment used only a budget boolean | Domain/recruitment source review | Finance/HR Planning | Resolved by shared Finance aggregate and routes |
| F-02 | Medium | Countries is global and cannot prove company isolation | Countries profile and `CompanyAuditableEntity` | API | Resolved by tenant/company/fail-closed aggregate tests |
| F-03 | Medium | Workforce Budget is a downstream planning capability and must not be treated as an Import dependency for Fiscal Years | Architecture review | Finance | Resolved by excluding Import from this feature; any future bulk authoring requires a separate approved feature contract |
| F-04 | High | Draft update replaced every generated period, causing SQL unique-index conflicts when the same codes were inserted before prior rows were soft-archived | Production edit response and update-handler review | API | Resolved by sequence reconciliation, identity preservation, archived-period restoration, and regression tests |
| F-05 | Manual | Runtime visual/device matrix requires live authenticated environments and explicit user acceptance before roadmap transition | Web/Mobile guides + `manual-acceptance/FISCAL-YEARS-STEP-01.md` | User + implementation agent | Automated UI contract audited and detailed scenario authored; execute it and record the user's acceptance or rejection |
| F-06 | High | Fiscal Year mutation handlers requested the shared `IUnitOfWork`; later module registrations could route the commit away from `AccountingDbContext`, leaving the new year unreadable and returning an unexpected error | Host module composition, Accounting handler/store/DI review, and error report `b23c4526-17cb-469e-9ca7-ba0196c0cb8b` | Accounting API | Resolved with `IAccountingUnitOfWork` and competing-registration regression coverage |
| F-07 | High | No authoritative company Current or per-user working-year context existed; a client-only dropdown would drift across devices and could affect the wrong user/company | Fiscal Years API/session/shell review plus user clarification | Accounting API + Web/Mobile composition | Reopened Step 01: persist both concepts separately, expose exact endpoints, and compose selectors without Shell/Platform owning Accounting |

## Verification ledger

| Layer | Command or check | Result | Date |
| --- | --- | --- | --- |
| Documentation baseline | Fiscal Years manifest check; `./documentation/system/Generate-Documentation.ps1 -Check` | All Fiscal Years required files exist | 2026-09-07 |
| API | API build; focused Fiscal Year tests; full suite | Focused 23/23 passed, including Closed and Locked reopen; full suite 429/430 with the inherited `OrganizationalStructureManagementTests.UpdateAsync_Branch_WorksCorrectly` company-isolation failure | 2026-09-06 |
| Database | Accounting migration plus pending-model check | Fiscal Years schema is owned by `AccountingDbContext` in `acc` and `20260922091842_InitialAccounting` | 2026-09-23 |
| Web | Feature lint, architecture, types, tests, production build | Passed; route `/finance/ledger-setup/fiscal-years` emitted | 2026-09-06 |
| Web full strict | `npm run type-check:strict` | Inherited failures in Organizational Structure and Basic Data; none in Fiscal Years | 2026-09-05 |
| Mobile | Feature lint, types, architecture, focused tests, full Jest suite | Fiscal Years and translation parity passed; full suite 146/148 with unrelated Recruitment translation debt and a concurrent tree timeout; the tree suite passed 7/7 standalone | 2026-09-06 |
| Mobile full tests | `npm test` | 143 passed; inherited Recruitment translation failure and shared-tree timeout | 2026-09-05 |
| UI audit | Creation, editing, viewing, listing/filtering, mock data on Web/Mobile | Focused source/contract audit passed; Step 01 live authenticated viewport/device smoke remains pending and prevents `Verified` | 2026-09-23 |
| Manual scenario readiness | Central template plus Fiscal Years Step 01 Web/device/security/i18n/UI cases | Scenario authored and registered; execution, case results, and explicit user decision remain pending | 2026-09-25 |
| Accounting unit-of-work binding | Focused `AccountingUnitOfWorkRegistrationTests`; Accounting module suite | Competing shared registrations before/after Accounting cannot intercept Fiscal Year persistence; create stores one year and 12 monthly periods | 2026-09-15 |

## Final reconciliation

- [x] Requested contract and platform decisions are frozen before runtime work.
- [x] Intentional Countries-reference differences are documented.
- [x] Import, Export, Chart, and Reporting are explicitly classified per platform.
- [x] Runtime evidence and canonical profiles exist.
- [ ] Step 01 live authenticated API-backed Web/Mobile journey and final reconciliation are complete (`Verified` pending).
- [ ] Company Current and isolated per-user/per-company working-year selection are implemented and included in the revised manual scenario.
- [x] A detailed versioned manual scenario is authored and registered in the feature evidence surface.
- [ ] The scenario has been executed, its results sent/recorded, and explicit user acceptance captured verbatim.
- [x] Final required-file manifest and feature recipes are registered/generated.
- [x] Inherited repository failures and manual release checks are separated from feature regressions.

## Hosted report replacement — 2026-12-20

The earlier v2 repair was superseded by fiscalyears v3 and fiscalyears-details v1. Both layouts passed English blue and Arabic orange PDF generation on the hosted demo. The FY-2026 filter returned a one-page PDF through the Angular download action in both languages. Superseded v1 and v2 were removed. See [the publication record](../../../reporting/features/crystal-report-manager/crystal-report-manager-evidence.md#hosted-demo-publication-and-cleanup--2026-12-20).

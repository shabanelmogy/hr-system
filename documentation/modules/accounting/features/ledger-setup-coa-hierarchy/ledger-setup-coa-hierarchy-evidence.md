# Accounting Chart of Accounts and Hierarchy Review Artifacts

## Metadata

| Field | Value |
| --- | --- |
| Feature | `ledger-setup-coa-hierarchy` / Slice 1 child `1B` |
| Plan | `accounting-core-gl` / `Slice 1 — Ledger setup spine` |
| Screen contract | `documentation/plans/business/accounting-core-gl/decomposition/ledger-setup-coa-hierarchy.md` |
| API route | `/api/v1/accounts` family |
| Web routes | `/finance/ledger-setup/accounts`, `/finance/ledger-setup/accounts` |
| Mobile routes | `/finance/ledger-setup/accounts`, `/finance/ledger-setup/accounts` |
| Review owner | Accounting Product + Architecture + implementation agent |
| Applied reference | `organizational-structure` interaction pattern only |
| Documentation state | Historical Phase 03 client implementation recorded; current v2 roadmap state is Queued behind Fiscal Years and Currency; Phase 06 live revalidation pending |
| Approved UI patterns | Accounts `P-002` + secondary `P-001` |
| Import | Required on Web; Deferred on Mobile |
| Reporting/export | Excluded in 1B |
| Customer Education | Required only after Phase 06 Verified |

## Requirement manifest

| ID | Requirement | Current evidence | API target | Web target | Mobile target | State |
| --- | --- | --- | --- | --- | --- | --- |
| R-01 | Accounting owns Account + hierarchy | Domain/DbContext/routes exist | Preserve | Consume | Consume | Verified current |
| R-02 | D-024 server proposed editable Account code | API `code-proposal` and typed form consumption | Implemented | Fetch/preserve on create | Fetch/preserve on create | API + Phase 02/03 static/focused verified; Phase 06 live pending |
| R-03 | Truthful Account page criteria/totals | API PageResponse + frozen allow-lists implemented | Implemented | Consume server total | Consume server total | API + typed clients implemented; Phase 06 live pending |
| R-04 | Account tree/detail/create/edit/archive/restore | API exists | Preserve/strengthen | Dedicated master/detail | Typed tree/detail | Phase 02/03 implemented; Phase 06 live pending |
| R-05 | Web Excel import diagnostics | API exists; update name validation parity closed | Implemented | Required import dialog | Deferred workbook upload | Phase 02/03 implemented; Phase 06 live pending |
| R-06 | RowVersion before protected actions | Detail/lifecycle API exists | Preserve | detail fetch before write | detail fetch before write | Phase 02/03 implemented; Phase 06 live pending |
| R-07 | No generic COA client runtime | Generic runtime retained only for untouched siblings | N/A | Typed COA routes no longer use catch-all | Typed COA routes no longer use catch-all | Resolved in Phase 02/03; sibling migration remains separate |
| R-08 | EN/AR, RTL, responsive/accessibility | shared systems exist | localized stable errors | static/focused checks | static/focused checks | Phase 02/03 checks recorded; Phase 06 live pending |
| R-09 | Local mock-data draft action | D-025 shared form contract | local only | Account/Currency/Fiscal Year + reachable sibling compatibility forms | Account/Currency/Fiscal Year + reachable sibling compatibility forms | Focused utility/static checks; no persistence; compatibility coverage does not close 1C–1H |
| R-10 | Distinct required `NameAr` and `NameEn` across Account API, forms, tree/list/detail/lookup/search and mock drafts | v2 child contract | Required | Required | Required | Contract frozen; live revalidation pending |

## Platform capability decisions

| Capability | API | Web | Mobile | Decision |
| --- | --- | --- | --- | --- |
| COA hierarchy | Required | Required SplitTreeView master/detail | Required AppHierarchicalTree | First-class workflow |
| Account list | Required typed page | Secondary/fallback only | Secondary when useful | server-owned criteria |
| Account hierarchy | Required | Required tree/detail | Required tree/detail | focused child surface |
| Cards | N/A | Excluded | Excluded | no proven value |
| Chart/report/import/export | N/A | Excluded | Excluded | outside 1B |
| Drag/reparent | No route | Excluded | Excluded | reopen only with explicit contract |
| Realtime/notification | Deferred | Deferred | Deferred | no correctness dependency |

## Evidence register

| ID | Claim | Source | Verification |
| --- | --- | --- | --- |
| E-01 | Account aggregate and invariants exist | Accounting Domain `Finance/LedgerSetup/Entities/Account.cs`, `Account.cs` plus removal migration | source inspection + module tests |
| E-02 | DB owns company code uniqueness and same-company parent/Currency FKs | `LedgerSetupConfigurations.cs` | EF model/migration inspection |
| E-03 | CQRS lifecycle exists | `SettingsAndAccountsCommands.cs`, `LedgerSetupLifecycleCommands.cs` | source + current 66/66 Accounting suite |
| E-04 | Account page is server-owned and truthful | `LedgerSetupQueries.cs`, `LedgerSetupStores.cs`, `AccountsController.cs` | PageResponse + focused runtime tests |
| E-05 | D-024 server proposal exists | `GetAccountCodeProposalQuery`, `AccountReadStore.GetCodeProposalAsync`, `AccountsController.CodeProposal` | source + focused runtime tests |
| E-06 | Web COA routes use the typed child while the umbrella generic renderer remains only for untouched siblings | typed COA pages/routes + `web-next/src/modules/accounting/ledger-setup/*` | source inspection + focused checks |
| E-07 | Cost Center proves SplitTreeView master/detail composition | `CostCenterTreeDiagram.tsx` + shared SplitTreeView | source + shared tests |
| E-08 | Currency proves typed Accounting Web/Mobile vertical patterns | `web-next/src/modules/accounting/currencies`, `mobile-react/src/modules/accounting/currencies` | source/tests |
| E-09 | Mobile Account route uses typed COA screens; the generic Ledger Setup module remains only for untouched siblings | Expo route files + typed COA composition + generic sibling module | source inspection + focused checks |
| E-10 | Typed COA clients and local mock generators exist | Web/Mobile typed COA forms/pages + feature `utils/mockData` and tests | source inspection + focused client checks |
| E-11 | Reachable generic sibling forms obey D-025 until typed replacement | Web/Mobile generic form + `ledgerSetupMockData` utilities/tests | required lookup gating, real IDs, distinct FX currencies and boolean type checks |

## Detail/write field contract

| Field | Create | Edit | Tree | Detail | Lookup | Rule |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Code | Yes | Yes | Yes | Yes | Yes | server proposal on create, editable, company-unique |
| NameAr/NameEn | Yes | Yes | Yes | Yes | Yes | required localized names |
| ParentAccountId | Yes | Yes | Yes | Yes | Yes | active same-company parent |
| ParentAccountId | Optional | Optional | represented structurally | Yes | No | no cycle; parent cannot post |
| AllowPosting | Yes | Yes | Yes | Yes | Yes | posting accounts have no children and children require a non-posting parent |
| ManualPostingPolicy | Yes | Yes | No | Yes | No | defined enum |
| CurrencyPolicy/SpecificCurrencyId | Yes | Yes | No | Yes | No | conditional Currency dependency |
| RowVersion | No | Required | No | Yes | No | protected writes/lifecycle |

## Lifecycle and permissions

| State | View | Create child | Edit | Archive | Restore |
| --- | --- | --- | --- | --- | --- |
| Active | Accounts:View | Accounts:Create when non-posting parent | Accounts:Edit | Accounts:Archive subject to dependencies | N/A |
| Archived | Accounts:View via status/detail | No | No | N/A | Accounts:Restore after revalidation |
| Global read-only | Allowed | Blocked client-side | Blocked | Blocked | Blocked |

API permissions remain authoritative in all cases.

## Import/reporting contracts

Web Excel import is Required with preview and row diagnostics. Mobile workbook upload is
Deferred. Report, chart and export remain Excluded for this child.

## Findings and handoffs

| ID | Severity | Finding | Evidence | Owner | Resolution |
| --- | --- | --- | --- | --- | --- |
| F-01 | High | Account code proposal was absent at runtime | D-024 + Phase 01 API implementation/tests | Accounting API | **Resolved Phase 01** |
| F-02 | High | Account page lacked a real total/criteria contract | Phase 01 PageResponse/read-store/query tests | Accounting API | **Resolved Phase 01** |
| F-03 | High | Web Accounts reuses SplitTreeView without the approved master/detail composition | LedgerSetupResourcePage vs CostCenterTreeDiagram | Web | **Resolved Phase 02; live Phase 06 evidence pending** |
| F-04 | High | Web/Mobile COA still use catch-all generic record/renderers | current Ledger Setup clients | Web/Mobile | **Resolved Phase 02/03 for COA routes; sibling generic runtime remains separate** |
| F-05 | Medium | Import validator and row-diagnostic contract were added | validator + focused test | Accounting API | **Resolved Phase 01** |
| F-06 | Medium | Tree nodes omit RowVersion by design, so protected actions require detail refresh | tree/detail contracts | Clients | Preserve explicit detail-fetch rule |
| F-07 | Medium | Mock action must not synthesize account identity or scope | D-025 + feature utility tests | Web/Mobile | **Resolved Phase 02/03; keep pure utility tests with future forms** |

## Verification baseline

| Layer | Check | Result | Date |
| --- | --- | --- | --- |
| Accounting module tests | `dotnet test Modules/Accounting/ErpSystem.Modules.Accounting.Tests/ErpSystem.Modules.Accounting.Tests.csproj -c Release --no-build --no-restore` | 80/80 PASS, including COA, import, lifecycle and account-determination evidence | 2026-12-20 |
| Unique-conflict host mapping | `dotnet test Tests/ErpSystem.IntegrationTests/ErpSystem.IntegrationTests.csproj -c Release --no-restore --filter FullyQualifiedName~GlobalExceptionHandlerTests.UniqueConstraintException_ReturnsStableConflictProblemDetails` | 2/2 PASS for SQL unique codes 2601/2627 → stable 409 | 2026-09-22 |
| Persistence model drift | `dotnet test Tests/ErpSystem.IntegrationTests/ErpSystem.IntegrationTests.csproj -c Release --no-restore --no-build --filter FullyQualifiedName~ModulePersistenceFoundationTests.EveryModuleDbContext_HasBaselineMigrationAndNoPendingModelChanges` | 1/1 PASS; 1B introduces no pending model change | 2026-09-22 |
| Architecture tests | `dotnet test Tests/ErpSystem.ArchitectureTests/ErpSystem.ArchitectureTests.csproj -c Release --no-restore --nologo` | 58/58 PASS | 2026-09-23 |
| Web focused tests | Angular full suite through `npm test` | 240 files, 1,159 tests PASS | 2026-12-20 |
| Web static gates | type-check + lint + architecture + development build | PASS | 2026-12-20 |
| Mobile focused tests | COA use-case/remote/repository/query-key/validation + typed and compatibility mock utility Jest suite | 211 suites, 642 tests PASS | 2026-12-20 |
| Mobile static gates | typecheck + lint + architecture | PASS, with one inherited import-order warning | 2026-12-20 |
| Planning | `./documentation/plans/Check-Planning.ps1` | PASS, with two pre-existing contract warnings outside Accounting | 2026-12-20 |
| Documentation — child/global recipes | `Generate-Documentation.ps1 -Check` | PASS — 540 registered recipes | 2026-12-20 |
| Diff | `git diff --check` | PASS | 2026-12-20 |
| Web synthetic runtime | `verify-accounting-slice1-batch1-browser.mjs` and account-determination fixture | PASS EN/AR at 390/1440; live hosted API and native browser acceptance remain open | 2026-12-20 |
| Mobile runtime | actual device/simulator journey | Not verified | 2026-12-20 |

## Final reconciliation

Phase 00 decision: **READY FOR CODING — 2026-09-22** for
`ledger-setup-coa-hierarchy` only. API Phase 01 and typed Web/Mobile Phase 02/03
implementation are now recorded, including the D-025 local mock-draft contract and
safe compatibility coverage for still-reachable sibling forms. The final manifest,
four books, recipes and generated child packets are registered; this state does not
mark Phase 06 Verified or authorize customer education. For the current v2 roadmap,
the child remains Queued until Fiscal Years and Currency are Closed; its eventual live
gate must revalidate Accounts `P-002`, Account hierarchy `P-001`, and independent
Arabic/English business-name parity on both Web and Mobile.

## UI review acceptance record — 2026-12-20

The review follows `documentation/guides/web/architecture/UI_REVIEW_ACCEPTANCE.md`.
The automated browser fixtures use the built Angular application with synthetic API
responses. They are separate from hosted/live and actual-device acceptance.

| Rendered structure | Functional result | Visual result | Accessibility result | Evidence |
| --- | --- | --- | --- | --- |
| Workspace header and actions | Verified | Verified for title/action reachability and asserted geometry | Not verified for keyboard traversal and screen reader announcement | `verify-accounting-slice1-batch1-browser.mjs`, EN/AR at 390/1440 |
| Accounts tree, selection and detail panel | Verified | Verified for selected detail visibility and bounded panel geometry | Not verified for full keyboard tree semantics | same fixture, tree node selection and detail assertions |
| Account edit and onboarding dialogs | Verified | Verified for dialog/content horizontal containment | Not verified for focus trap and Escape keyboard checks | same fixture, real open/close clicks and geometry assertions |
| Company settings tabs and save action | Verified | Verified for compact and desktop viewport bounds | Not verified for keyboard tab order | same fixture, EN/AR at 390/1440 |
| Account Determination | See grid review below | See grid review below | See grid review below | Both tabs use the shared record footer |
| Accounts tree pagination | Not applicable to the tree | Separate grid mode not verified here | Not verified | The tree checks do not cover grid paging |

The implementation reuses the reviewed shared owners. Accounts use the shared
`SplitTreeView`, `MyDataGrid`, `PageHeader`, `DialogPanel` and shared form controls.
Mobile uses `AppHierarchicalTree`, `AppListScreen`, `AppDataTable`, `AppForm` and
shared feedback/confirmation components. No parallel tree, grid, form shell or page
footer was introduced for the Account surface.

### Account Determination grid review

Reviewed consumers under `web-angular/src/app/` before aligning the two grids:

- `modules/accounting/ledger-setup/pages/fiscal-years-page/fiscal-years-page.html`
  and its SCSS use the shared `collection-page.shell`, compact `PageHeader`,
  reference `MyDataGrid`, `toolbarFilters`, sticky row actions and record navigation.
- `modules/reference-data/geographical-information/countries/pages/countries-read-page/countries-read-page.html`
  uses the same `CollectionFooter` through `MyDataGrid.recordNavigation`.
- `platform/settings/pages/settings-page/settings-page.html` places filled
  `ContentTabs` directly in the collection shell. The tab panel supplies the
  bounded height for the grid. The local collection owns each tab's known total.
- PrimeNG MCP 22 returned Tabs, Table and Paginator metadata. The flexible
  table requires a bounded flex parent. Application footer behavior is verified
  separately against the rendered Angular components.

The original three mappings and one profile never crossed a page boundary.
The intermediate native page footer and the experimental global card change
were discarded. No shared card or footer styles changed for this correction.

| Rendered structure | Functional | Visual | Accessibility |
| --- | --- | --- | --- |
| Header, filters and tabs | Switched both tabs. Expanded and collapsed criteria at 390, 844 and 1440. | Footer reachable with criteria open. Desktop navigation expanded and collapsed at 1440. | Full header and filter tab order not verified. |
| Both grids and record navigation | 23 rows per tab. Changed 10 to 25 and back, scrolled to and clicked the last row. Crossed 10 to 11 and back. Checked final partial page, first and last disabled states. | Measured counter, arrows, page count and size selector against clipping ancestors and each other. One arrow group. At 844×390, scroll inside the collection to see the entire header and first row or the complete footer. Narrow tables use horizontal scrolling. | Accessible arrow names, End, ArrowUp, Enter and focus across pages verified. Screen reader not verified. |
| Row actions, dialogs and feedback | Demo View opened and closed. Fixture opened Add Mapping and ran Resolution Preview. Demo empty profiles showed 0 / 0 and disabled arrows. | Dialog horizontal bounds checked. Error, denied and loading states not verified here. | Full dialog keyboard traversal not verified. |
| Selection, Cards and cursor totals | Not applicable to these two known-total grids without bulk selection or Cards. | Countries and Audit ran separately as reference cases. | No selection or cursor support inferred for Accounting. |

From `web-angular`, run `npm run build`, then
`node scripts/verify-accounting-account-determination-browser.mjs` and
`node scripts/verify-system-audit-layout-browser.mjs`. Built fixtures used EN/AR
at 390×740 and 1440×740 light, 800×740, 844×390 and 1152×592 dark. The last
size models 125% of a 1440×740 window. Native zoom was not tested.
Captures are in `.codex-tmp/angular-account-determination/` and
`.codex-tmp/audit-layout/`. The separate live check used local Angular on
4210 with the hosted demo API, Admin, EN dark, 1366×720. The 12 mappings
supported wheel scrolling, 10 → 11 → 12 → 10 → 1 and 5/25/10 rows per page.
See `.codex-tmp/ad-live-scroll.png` and `.codex-tmp/ad-live-next.png`.
The demo contained zero profiles. No accounting data was written.

### Angular Excel import review — 2026-12-21

The [reuse inventory and modal contract](ledger-setup-coa-hierarchy-web.md#excel-import-reuse-review--2026-12-21)
describe the existing upload owner and reviewed consumers. The previous feature
wrapper placed the footer outside the visible preview and duplicated file details.

| Structure | Functional | Visual | Accessibility |
| --- | --- | --- | --- |
| Heading, file actions and requirements | Verified template download, real chooser, replacement, clearing, closing and reopening. | Inspected the empty and populated modal. One selected name and one count are shown. Commands remain in the modal footer. | Verified named actions, keyboard requirements disclosure and Escape. Screen reader behavior remains unverified. |
| Feedback and validation | Missing required values and duplicate codes block the batch. A blank worksheet line preserves the next source row number. Replacing the file clears rejected data. API row diagnostics are mapped back to the matching worksheet row after a rejected submit. | Checked bilingual alert, five status tiles and per-row messages. Narrow grids scroll horizontally for additional columns. | Error uses the shared alert. Name and status are supplied by the shared controls. Server-diagnostic row mapping is covered by the focused utility test. |
| MyDataGrid and CollectionFooter | Verified 13 rows, transitions 5 to 6 and back, final partial page and 5 to 10 page size. | Measured the record counter, arrows, page summary and size selector against clipping ancestors and one another. At 844×390, scroll inside the dialog between the header and the entire footer. | Verified End, ArrowUp, Enter and first/last disabled controls. |
| Search, selection, row actions, cursor totals and alternate views | Not applicable to this read-only, known-total file preview. | Not applicable. | Not applicable. |

The built browser fixture in web-angular/scripts/verify-coa-import-browser.mjs
covered EN and AR at 390×844 and 1366×720 dark, 844×390 and 1440×900 light.
The fixture intercepted the final POST and checked all 13 rows, Arabic text,
absence of display metadata and a fresh dialog after success. The Countries
import smoke check also passed with the original policy. Its workspace locator
targets the outer scroll viewport instead of matching the nested preview grid.
The focused import/page Angular run passed 3 tests, including server-diagnostic row mapping. Build, lint, type checking and
architecture passed. The repository-wide format gate stopped the full check
on 422 files outside this change.

Live Admin on local Angular port 4210 with the hosted demo API downloaded and
previewed the XLSX template, an XLS conversion and UTF-8 CSV with 1,000 rows.
Arabic names and leading zeroes were preserved. A 1,001-row file was rejected.
The live run stopped before submission. The separate company realtime hub
negotiation returned a CORS error. It did not prevent these checks. No live
records were created. Native zoom and a physical device were not tested.
Captures are under .codex-tmp/coa-import/ and .codex-tmp/imp-after-full.png.

## Handoff

The continuation receipt is [HANDOFF_2026-12-21.md](HANDOFF_2026-12-21.md).
It is indexed centrally as [FOLLOW-040](../../../../plans/notes/FOLLOW_UPS.md).

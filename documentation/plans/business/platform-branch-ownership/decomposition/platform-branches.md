# Platform Branches — Screen / Workflow Contract

> **Contract version:** `2.0`
>
> Authorized slice **S1 — Branch master in Platform** (`platform-branches`) from `documentation/plans/business/platform-branch-ownership/PLAN.md` and `ADR-009`. Moves `Branch` ownership from HR (`hr.Branches`, `OrganizationalStructure:*`) to Platform (`platform.Branches`, `Branches:*`, `IBranchDirectory`) across the API, `web-angular`, and `mobile-react`. `web-next` is retired and explicitly excluded (`D-011`, `D-013`).

Execution order marker: API → Web → Mobile → integrated live verification → documentation/closure

## 0. Contract metadata

| Field | Value |
| --- | --- |
| Contract version | `2.0` |
| Plan ID | `platform-branch-ownership` |
| Authorized slice | `S1 Branch master in Platform` |
| Child Feature ID | `platform-branches` |
| Child feature name | Platform Branch master, `IBranchDirectory`, and client Administration workspaces |
| Owner | `Platform` |
| Depends on | Platform Tenant/Company foundation, `ADR-009`, `web-angular` & `mobile-react` Administration shells |
| Execution status | `Closed` |
| Status evidence | `documentation/plans/business/platform-branch-ownership/PLAN.md` (`ACTIVE_FEATURE_STEP`) |

## 1. Child boundary and outcome

Business workflow owned by this child:
Company administrators manage `platform.Branches` (list, search/filter, view, create, bulk import, edit, archive, restore, operational close/reopen, and unique active headquarters assignment) under `Branches:*` permissions, while `Platform` publishes `IBranchDirectory` (active check, active list, batch ID lookup, search IDs) and `BranchArchivedEvent`/`BranchRestoredEvent` contracts for consumer modules (`HR`, `ReferenceData`). HR keeps only scalar `BranchId` references plus HR-owned `BranchManagerAssignment` (`D-003`).

Independent acceptance outcome:
A company without HR entitlement can manage its branches through Platform `/api/v1/branches` and the Administration branch workspaces on `web-angular` and `mobile-react`; HR modules (`OrganizationalStructure`, `AttendanceDevices`, `WorkforcePlanning`, `Recruitment`) operate with scalar `BranchId` + `IBranchDirectory` without any EF navigation to `Branch`; both EF migrations (`PlatformDbContext`, `HrDbContext`) have zero model drift and pass API, Web, and Mobile test suites.

Explicitly outside this child:
- Slice `S2` (`platform-user-branch-access`: `UserBranchAccess`, `ICurrentBranchScope`, `IBranchScoped`, Branch Admin role bundle).
- `web-next` runtime changes (retired reference only per `D-011`).
- HR branch-manager CRUD UI beyond schema retention (`BranchManagerAssignment`).

## 2. UI Pattern Gate (mandatory before implementation)

Completed against `documentation/guides/shared/SCREEN_PATTERN_CATALOG.md` and `documentation/guides/shared/PERMISSION_MODEL.md`. `web-next` is omitted as an active UI surface per `D-011` and recorded only as the read-only study baseline (`D-013`).

| Screen ID | Platform | Route / entry | User job | Data / interaction shape | Primary Pattern ID | Sub-pattern / form decision | Exact reviewed reference source path | Platform status | Grid / Table / Cards / Tree / Detail / Report / Import / Export / Chart (R/D/E) | Loading / empty / error / forbidden / dirty / conflict states | Offline policy | Mock-data policy | Permission / scope | Responsive / RTL / accessibility | Deviation and reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| platform-branches-workspace | Web | /administration/branches | Manage company branches, headquarters status, operational dates, and lifecycle | Server-managed collection + reactive modal dialog form | P-001 | Grid and Cards view toggle with single sectioned Signal Forms modal dialog (`FormContainer`) | web-angular/src/app/modules/reference-data/geographical-information/states/pages/states-page/states-page.ts; web-angular/src/app/modules/hr/branches/pages/branches-page/branches-page.ts; reference web-next/src/modules/hr/basic-data/organizational-structure/management/pages/BranchesPage.tsx | Implemented | Grid Required; Cards Required; Detail Required; Import Required (API bulk + UI parity review); Tree Excluded; Report Excluded; Export Excluded; Chart Excluded | Loading indicator, default/search empty feedback, retryable error banner, forbidden/read-only guard, dirty close confirmation (`FormCloseGuard`), headquarters/duplicate conflict message under form/field | Online authoritative reads and writes; no offline queueing or local mutation synthesis | No fabricated identity, tenant/company scope, or server conflict state; dev fixture scripts mock server endpoints explicitly | `Branches:View`, `Branches:Create`, `Branches:Edit`, `Branches:Archive`, `Branches:Restore`; current Tenant + Company from authenticated actor | Shared `PageHeader`, `MyDataGrid`, cards, `DialogPanel`, `FormContainer`, EN/AR localization and RTL theme across `390x844`, `844x390`, `1440x900` | No HR module entitlement required; uses `/api/v1/branches` and `Branches:*` instead of HR `/api/v1/organizational-structure/branches` |
| platform-branches-workspace | Mobile | /(main)/administration/branches | Manage company branches and consume Platform branch lookups in HR forms on mobile devices | Server-managed collection + full-screen/modal `AppForm` + shared lookup hook | P-001 | `AppListScreen` with Table/Cards toggle and stacked `AppForm` | mobile-react/src/modules/hr/basic-data/organizational-structure/presentation/screens/BranchesScreen.tsx; mobile-react/src/modules/hr/basic-data/organizational-structure/presentation/screens/OrganizationalStructureManagementScreen.tsx | Implemented | Table Required; Cards Required; Detail Required; Import Required; Tree Excluded; Report Excluded; Export Excluded; Chart Excluded | Loading spinner/refresh, empty search/status feedback, retryable error view, RouteGuard + read-only enforcement, dirty form confirmation, server validation/conflict inline feedback | Online authoritative reads and writes; cached queries marked stale only, no optimistic offline mutation claims | Deterministically valid local draft mock helper in form only when allowed; never fabricates identity or scope | `Branches:View`, `Branches:Create`, `Branches:Edit`, `Branches:Archive`, `Branches:Restore` for management; `[TenantMember]` `/api/v1/branches/lookup` for HR dropdowns | Native Table/Cards adaptation via shared `AppListScreen`, `AppDataTable`, `AppDataCard`, `AppForm`, safe area, RTL EN/AR support, 44pt touch targets | Moved out of `src/modules/hr/...` into `src/platform/tenant-administration/branches/` with legacy HR route redirecting to Administration |

## 3. Closest existing reference

| Reference | Exact path/screen | What is reused | What intentionally differs |
| --- | --- | --- | --- |
| `web-angular` States & prior B1 Branches | `web-angular/src/app/modules/reference-data/geographical-information/states`; `web-angular/src/app/modules/hr/branches` | Shared `PageHeader`, `MyDataGrid`, cards, `DialogPanel`, `FormContainer`, `FormCloseGuard`, `ConfirmationDialog`, Signal Forms state | Owned by `platform/branches`, calls `/api/v1/branches`, checks `Branches:*` grants without HR `managerId` or HR entitlement |
| `mobile-react` Organizational Structure & `CompanyEmailTemplates` | `mobile-react/src/modules/hr/basic-data/organizational-structure/presentation/screens/OrganizationalStructureManagementScreen.tsx`; `api/Modules/Platform/.../CompanyEmailTemplates` | Layered domain/data/application/presentation structure, `AppListScreen`, `AppForm`, import sheet, bilingual error handling | Standalone Platform resource endpoints (`/api/v1/branches` + `close`/`reopen`), independent `Branches:*` permissions, HR forms consume `useBranchLookup` |

## 4. Reuse and composition contract

| Need | Existing reusable component/source | Decision | Exact use or extension |
| --- | --- | --- | --- |
| Web workspace & grid | `web-angular/src/app/shared/ui/public-api.ts` (`PageHeader`, `MyDataGrid`, `DialogPanel`, `FormContainer`, `FormCloseGuard`, `ConfirmationDialog`, `ActionButton`, `StatusBadge`) | Reuse | Move existing B1 feature folder from `modules/hr/branches` to `platform/branches` and update transport/policy contracts |
| Mobile list/form/import | `mobile-react/src/shared/components/` (`AppListScreen`, `AppDataTable`, `AppDataCard`, `AppForm`, `ConfirmationDialog`) | Reuse | Compose Platform `BranchesScreen` using shared mobile list/form primitives and reuse shared import modal conventions |
| Platform atomic locking & scoping | `PlatformDbContext.ExecuteAtomicallyAsync`, `ConfigureScopeFilters` | Reuse | Enforce company isolation and atomic bulk branch creation in `PlatformDbContext` |
| Cross-module branch lookup | New `IBranchDirectory` in `ErpSystem.Modules.Platform.Contracts.Branches` | New contract | Replace all HR `HrDbContext.Branches` queries and EF navigations with batch `GetByIdsAsync`, `IsActiveAsync`, `ListActiveAsync`, `SearchIdsAsync` |

## 5. Screen and workspace contract

| Surface | Required / Deferred / Excluded | Layout/workspace | Primary user actions |
| --- | --- | --- | --- |
| List/Grid/Table/Cards | `Required` on Web and Mobile | Server-paged/sorted/filtered list with active/archived/all status toggle | Search (code/EN/AR), switch Grid/Cards or Table/Cards, sort, paginate |
| Tree/Hierarchy | `Excluded` | Flat company-scoped master | N/A |
| Detail/View | `Required` on Web and Mobile | Modal detail/edit view showing code, names, time zone, opened/closed dates, contact, HQ, active/archived state | Inspect metadata and launch edit or archive/restore |
| Create/Edit | `Required` on Web and Mobile | Shared form dialog (`FormContainer` / `AppForm`) with client + server field validation | Create branch, edit branch identity/contact/HQ, toggle headquarters flag |
| Report/Import/Export/Chart | `Import` `Required`; `Report`/`Export`/`Chart` `Excluded` | Bulk create up to 100 rows via `/api/v1/branches/bulk` | Validate/submit bulk branch import where `Branches:Create` is held |
| Operational Close/Reopen | `Required` in API (`Branches:Edit`); optional/future UI polish on existing form (`Deferred` UI modal extension not blocking S1 parity) | Platform API exposes `POST /api/v1/branches/{id}/close` and `reopen` closing `FOLLOW-035` | API closes with `ClosedOn >= OpenedOn` or reopens; Web/Mobile reflect `closedOn`/`isOperationallyActive` |

## 6. Typed transport and server criteria

| Concern | Exact contract |
| --- | --- |
| Typed request/response | `BranchItem`, `BranchLookupItem`, `BranchMutationRequest`, `BranchBulkCreateRequest`, `BranchBulkCreateResponse`, `CloseBranchRequest` under `ErpSystem.Modules.Platform.Application.Features.Branches` |
| Canonical routes | API: `/api/v1/branches` in `BranchesController.cs`; Web: `/administration/branches`; Mobile: `/(main)/administration/branches` |
| Server search/filter/sort | Page `1..100000`, `pageSize` `1..100`, `status` (`active|archived|all`), `searchField` (`all|code|nameEn|nameAr`), `searchOperator` allow-list, `sortBy` (`nameEn|nameAr|code|createdOn`), `sortDirection` (`asc|desc`) |
| Paging/limits | `PageResponse(BranchItem)` server metadata (`TotalCount`, `TotalPages`, `HasNext`); bulk limit `1..100` |
| Domain errors / ProblemDetails | `Branches.NotFound`, `Branches.DuplicateCode`, `Branches.DuplicateNameEn`, `Branches.DuplicateNameAr`, `Branches.HeadquartersExists`, `Branches.CannotArchiveOnlyHeadquarters`, `Branches.InUse` / validation `ClosedOn >= OpenedOn` |
| Permission and tenant/company scope | `[TenantMember]` controller; `Branches:View/Create/Edit/Archive/Restore` on management actions; `[TenantMember]` only on `GET /api/v1/branches/lookup` |
| Cross-module contract | `IBranchDirectory`, `BranchDirectoryItem`, `BranchArchivedEvent`, `BranchRestoredEvent` in `ErpSystem.Modules.Platform.Contracts.Branches` |
| Persistence/schema/migration | `PlatformDbContext.Branches` -> `platform.Branches`; `HrDbContext.BranchManagerAssignments` -> `hr.BranchManagerAssignments`; `hr.Branches` and all HR FK links dropped cleanly |

### Permission Action Matrix

| Actor | Resource | User action | API endpoint / message | Exact permission | Scope | Read-only behavior | Web control + direct guard | Mobile control + direct guard | EN label | AR label | Denial test |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Tenant Admin | `Branches` | List / View branch | `GET /api/v1/branches`, `GET /api/v1/branches/{id}` | `Branches:View` | Tenant + Company | Allowed read-only | `branchesGuard` + Administration launcher/nav | `RouteGuard` + Administration links | View branches | عرض الفروع | `PlatformBranchTests` |
| Tenant User | `Branches` | Lookup active branches for dropdowns | `GET /api/v1/branches/lookup` | `[TenantMember]` | Tenant + Company | Allowed read-only | Future HR forms use Platform lookup | `useBranchLookup` in Department/Workforce forms | Authenticated lookup | بحث الفروع للمستخدمين | `PlatformBranchTests` |
| Tenant Admin | `Branches` | Create / Bulk import branch | `POST /api/v1/branches`, `POST /api/v1/branches/bulk` | `Branches:Create` | Tenant + Company | Hidden & blocked `403` | Create / Import button gated on `branchGrants.create` | Create / Import gated on `permissions.CreateBranches` | Create branches | إضافة فرع | `PlatformBranchTests` |
| Tenant Admin | `Branches` | Edit / Close / Reopen branch | `PUT /api/v1/branches/{id}`, `POST close`, `POST reopen` | `Branches:Edit` | Tenant + Company | Hidden & blocked `403` | Edit row action gated on `branchGrants.edit` | Edit action gated on `permissions.EditBranches` | Edit branches | تعديل فرع | `PlatformBranchTests` |
| Tenant Admin | `Branches` | Archive branch | `DELETE /api/v1/branches/{id}` | `Branches:Archive` | Tenant + Company | Hidden & blocked `403` | Archive row action gated on `branchGrants.archive` | Archive action gated on `permissions.ArchiveBranches` | Archive branches | أرشفة فرع | `PlatformBranchTests` |
| Tenant Admin | `Branches` | Restore branch | `POST /api/v1/branches/{id}/restore` | `Branches:Restore` | Tenant + Company | Hidden & blocked `403` | Restore row action gated on `branchGrants.restore` | Restore action gated on `permissions.RestoreBranches` | Restore branches | استعادة فرع | `PlatformBranchTests` |

## 7. Create, edit, view, and lifecycle contract

| Journey/action | Entry state | User interaction | Server action/state change | Result/read-only behavior |
| --- | --- | --- | --- | --- |
| Create | Authorized (`Branches:Create`) | Open create modal, fill Code/NameEn/NameAr/TimeZone/OpenedOn/Contact/HQ, submit | Validates uniqueness and single active HQ; persists to `platform.Branches` | Returns `201` `BranchItem`; updates list; blocked in read-only sessions |
| Edit | Active branch (`Branches:Edit`) | Open edit dialog, modify fields or HQ toggle, save | Checks duplicate code/names and other active HQ conflict | Returns `200` `BranchItem` |
| View/detail/preview | Authorized (`Branches:View`) | Open detail/edit dialog in read mode or readonly session | Reads `/api/v1/branches/{id}` | Shows all branch fields; mutations hidden when read-only |
| Archive/restore/other lifecycle | Authorized (`Archive` / `Restore` / `Edit`) | Trigger Archive, Restore, Close, or Reopen | Archive blocks if only active HQ; Restore blocks if another active HQ exists; Close enforces `ClosedOn >= OpenedOn` | Status updated (`204` or `200`); `hr.Branches` completely removed |

## 8. UX states, permissions, offline, and mock data

| Concern | Contract |
| --- | --- |
| Loading / empty / error / retry | Shared page/list feedback shells display loading spinners, empty states, and retry actions without blank flashes |
| Permission / forbidden / read-only | API enforces `[HasPermission(PlatformPermissions.*)]` + `[TenantMember]`; Web/Mobile hide disallowed actions and disable write controls when read-only |
| Archived / locked | Status filter `active|archived|all` surfaces archived branches for `Restore`; closed branches display `ClosedOn` and `IsOperationallyActive = false` |
| Unsaved changes / destructive confirmation | Web `FormCloseGuard` + `ConfirmationDialog`; Mobile dirty prompt + `ConfirmationDialog` |
| Offline / stale / conflict | Online authoritative reads and writes; no local offline write queue or fabricated success |
| Mock data | Browser Playwright scripts and mobile unit tests stub server responses cleanly without faking tenant/company identity |

## 9. Concurrency, transactions, and consistency

Single-branch mutations rely on SQL Server unique indexes `(TenantId, CompanyId, BranchCode/NameEn/NameAr)` plus `RowVersion` concurrency tokens and `PlatformDbContext.ExecuteAtomicallyAsync` (`sp_getapplock`) during bulk creation to guarantee uniqueness and the single-active-headquarters invariant under concurrent requests.

## 10. i18n, RTL, accessibility, and responsive behavior

Uses existing catalog keys (`organizationalStructure.*`, `errors.*`, `actions.*`) in `web-angular` and `mobile-react` without modifying `web-next` (`D-011`). Verified on responsive Web viewports (`390×844`, `844×390`, `1440×900`) EN/AR RTL and Mobile native layout gates.

## 11. Vertical execution ledger (strict one-active-step gate)

| Order | Stage | Status | Entry gate | Required evidence / exit gate | Evidence path |
| ---: | --- | --- | --- | --- | --- |
| 1 | API | Closed | Decomposition contract approved & `Check-Planning.ps1` clean | `platform.Branches`, `IBranchDirectory`, `Branches:*`, HR refactor + `BranchManagerAssignment`, EF migrations with zero drift, `dotnet test` green | api/Modules/Platform/ErpSystem.Modules.Platform.Presentation/Features/Platform/Branches/V1/BranchesController.cs |
| 2 | Web | Closed | API stage Verified | `web-angular/src/app/platform/branches/` on `/api/v1/branches` & `Branches:*`, `npm run check` + `verify-company-branches-browser.mjs` 6/6 EN/AR | web-angular/src/app/platform/branches/ |
| 3 | Mobile | Closed | Web stage Verified | `mobile-react/src/platform/tenant-administration/branches/` + HR lookup switch to `/api/v1/branches/lookup`, `npm run check` passing | mobile-react/src/platform/tenant-administration/branches/ |
| 4 | Integrated live verification | Closed | API, Web, and Mobile stages Verified | Migration apply on LocalDB + API/Web/Mobile suites verified together (note pre-production mock/fixture client verification boundary) | documentation/plans/business/platform-branch-ownership/PLAN.md |
| 5 | Documentation and closure | Closed | Integrated live verification Verified | Updated `PLAN.md`, `COMPANY_ADMIN_PARITY_2026-11-13.md`, `FOLLOW-035`, superseded notes `E-031`/`F-04`/`E-006`, `Check-Planning.ps1` & `Generate-Documentation.ps1 -Check` | documentation/plans/business/platform-branch-ownership/PLAN.md |

**Next-step rule:** Only `platform-branches` (`S1`) executes now; `S2` (`platform-user-branch-access`) remains `Blocked` per `PLAN.md`.

## 12. Verification contract

| Layer | Required evidence/test | Critical scenario | Result |
| --- | --- | --- | --- |
| Domain/Application | `PlatformBranchTests` | Duplicate conflicts, HQ uniqueness, archive sole-HQ guard, Close/Reopen date invariants | Verified (`Platform.Tests` 403/403 passed) |
| API/transport | `BranchesController`, `PlatformContractsArchitectureTests`, HR suites | `Branches:*` authorization, `[TenantMember]` lookup, `IBranchDirectory` cross-module batch reads | Verified (`HR.Tests` 149/149; `ArchitectureTests` 70/70 runnable, 1 `pwsh`-missing `MigrationScript_WhatIf` failure) |
| Persistence/migration | `Add-ErpModuleMigrations`, `Test-ErpModuleModelDrift`, LocalDB apply | `platform.Branches` created, `hr.Branches` dropped, `hr.BranchManagerAssignments` created, zero drift | Verified (`Test-ErpModuleModelDrift` Exit 0 on all 9 modules; `IntegrationTests` 195 passed / 3 opt-in browser skips) |
| Web | `npm run check` + `verify-company-branches-browser.mjs` | Full EN/AR CRUD/archive/restore/HQ journeys via `/api/v1/branches` | Verified (`207` files / `1,087` tests + production build; `6/6` EN/AR browser checks) |
| Mobile | `npm run check` (`permissions-parity`, `check:contracts`, `check:i18n`, Jest) | Permission parity, route manifest, Platform branch screen, HR form lookup switch | Verified (`206` suites / `640` tests, `92` routes / `38` endpoints / `264` members) |
| E2E/manual/live | Hosted API + client smoke where runnable locally | Fresh DB migrations apply; Playwright fixture verification (`6/6`) | Verified locally (`IntegrationTests` clean-DB LocalDB idempotency + Web Playwright `6/6`; hosted live QA tracked under `PROD-005`/`PROD-026`) |

## 13. Child exit gate

This child is complete only when:

- [x] Contract version is current and every screen/platform row passes the UI Pattern Gate.
- [x] No `Candidate` pattern remains; any new pattern is registered and reviewed.
- [x] Its boundary is implemented without absorbing sibling workflows.
- [x] Screen/workspace behavior matches the approved pattern and plan.
- [x] Reused components and any generic extensions match the reuse audit.
- [x] Typed transport, server criteria, permissions, and persistence are verified.
- [x] API → Web → Mobile → integrated live verification evidence is recorded in order.
- [x] i18n/RTL/accessibility/responsive and offline/mock-data requirements are verified.
- [x] Documentation/manifest/recipe and required customer education are reconciled.
- [x] The roadmap records this feature `Verified`/`Closed` before the next feature becomes `Active`.

# Platform User Branch Access — Screen / Workflow Contract

> **Contract version:** `2.0`
>
> Authorized slice **S2 — Branch-restricted access** (`platform-user-branch-access`) from `documentation/plans/business/platform-branch-ownership/PLAN.md`. Introduces Platform `UserBranchAccess` (`AllBranches` / `SelectedBranches`), server-side `ICurrentBranchScope` + `IBranchScoped`/`IOptionalBranchScoped` enforcement across all branch-bearing entities (`D-008`, `D-014`), the seeded `Branch Admin` role template (`D-010`), realtime branch scoping, and the Users Branch Access editor on both `web-angular` and `mobile-react` (`D-012`, `D-015`). `web-next` is excluded (`D-011`).

Execution order marker: API → Web → Mobile → integrated live verification → documentation/closure

## 0. Contract metadata

| Field | Value |
| --- | --- |
| Contract version | `2.0` |
| Plan ID | `platform-branch-ownership` |
| Authorized slice | `S2 Branch-restricted access` |
| Child Feature ID | `platform-user-branch-access` |
| Child feature name | `UserBranchAccess`, server-side branch scope enforcement, `Branch Admin` role template, and Web/Mobile Users Branch Access editors |
| Owner | `Platform` |
| Depends on | `platform-branches` (S1 Closed), `UserCompanyPermissions` pattern, `web-angular` & `mobile-react` Users screens (`D-015`) |
| Execution status | `Closed` |
| Status evidence | `documentation/plans/business/platform-branch-ownership/PLAN.md` |

## 1. Child boundary and outcome

Business workflow owned by this child:
Tenant administrators configure each user's per-company branch access (`AllBranches` or `SelectedBranches` with one or more active branches, monotonic `Revision`, `RowVersion`, atomic audit, and immediate cache invalidation) under `UserBranchAccess:View/Edit`. Users without an explicit assignment keep `AllBranches` (`D-009`). Restricted users (`SelectedBranches`) automatically see and mutate **only** records belonging to their allowed branches across `Platform`, `HR`, and `ReferenceData`, and company-level records (`BranchId = null`) are completely hidden on reads and forbidden on writes (`D-014`). Cross-branch writes require both source and target branches in scope. The seeded `Branch Admin` system role grants business-module actions plus `Branches:View` while excluding tenant/company platform administration (`D-010`), and assigning the role prompts the administrator to review branch access without changing scope automatically.

Explicitly outside this child:
- `web-next` runtime changes (`D-011`).
- Branch hierarchy/regions or branch identity inside JWT access tokens (`D-005`).
- Branch-level fiscal/EGS settings (owned by Accounting / EInvoicing).

## 2. UI Pattern Gate (mandatory before implementation)

Completed against `documentation/guides/shared/SCREEN_PATTERN_CATALOG.md` and `documentation/guides/shared/PERMISSION_MODEL.md`. `web-next` is omitted as an active UI surface per `D-011`.

| Screen ID | Platform | Route / entry | User job | Data / interaction shape | Primary Pattern ID | Sub-pattern / form decision | Exact reviewed reference source path | Platform status | Grid / Table / Cards / Tree / Detail / Report / Import / Export / Chart (R/D/E) | Loading / empty / error / forbidden / dirty / conflict states | Offline policy | Mock-data policy | Permission / scope | Responsive / RTL / accessibility | Deviation and reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| platform-user-branch-access-editor | Web | `/administration/users` (row action dialog) + `UserEditor` `Branch Admin` prompt | View and edit a user's company branch scope (`AllBranches` / `SelectedBranches`) | Modal dialog with mode selector + branch multi-select (`FormContainer` / Signal Forms) | P-002 | Single Signal Forms dialog opened from Users Grid/Cards row actions (matching `UserCompanyPermissions` pattern) | `web-angular/src/app/platform/users/pages/users-page/users-page.ts`; `web-angular/src/app/platform/roles/pages/permissions-page/permissions-page.ts` | Adapted | Grid/Table/Cards/Tree/Report/Import/Export/Chart Excluded; Detail/Edit Dialog Required | Loading, empty branches warning, retryable error, read-only/forbidden, dirty close guard, `409` revision conflict with reload | Online authoritative | No fabricated scope/branch ids | `UserBranchAccess:View`, `UserBranchAccess:Edit`; Tenant + Company | Shared `DialogPanel`, `FormContainer`, `OptionSelect`/`MultiReferenceField`, EN/AR RTL across `390x844`, `900x640`, `1440x900` | Standalone dialog from Users row action instead of inline tab inside the identity editor, keeping `Revision` and `RowVersion` isolated |
| platform-user-branch-access-editor | Mobile | `/(main)/administration/users` (row action modal) + `ManagedUserForm` `Branch Admin` prompt | View and edit a user's company branch scope (`AllBranches` / `SelectedBranches`) | Modal `AppForm` sheet with mode selector + branch multi-select | P-002 | `AppModal` + `AppForm` matching `UserPermissionsForm` | `mobile-react/src/platform/administration/presentation/users/components/UserPermissionsForm.tsx`; `mobile-react/src/platform/administration/presentation/users/screens/UserManagementScreen.tsx` | Adapted | Grid/Table/Cards/Tree/Report/Import/Export/Chart Excluded; Detail/Edit Modal Required | Loading, empty branches warning, retryable error, read-only/forbidden, `DiscardChangesDialog`, `409` revision conflict with reload | Online authoritative | No fabricated scope/branch ids | `UserBranchAccess:View`, `UserBranchAccess:Edit`; Tenant + Company | Shared `AppModal`, `AppForm`, `AppSelectField`, `AppMultiSelect`, safe area, RTL EN/AR | Mirrors Web isolated revisioned editor |

## 3. Closest existing reference

| Reference | Exact path/screen | What is reused | What intentionally differs |
| --- | --- | --- | --- |
| `UserCompanyPermissions` (API) | `api/Modules/Platform/.../Features/Security/UserPermissions/` | Aggregate `Revision`/`RowVersion`, atomic `sp_getapplock`, `SecurityAuditEvent`, `GET/PUT {userId}` controller | Manages `UserBranchAccess` mode + branch ids, invalidates `IUserBranchScopeResolver`, never forces session revocation on scope change alone |
| `web-angular` Users + Roles Permissions | `web-angular/src/app/platform/users/`; `web-angular/src/app/platform/roles/` | Shared `DialogPanel`, `FormContainer`, `MultiReferenceField`, `FormCloseGuard`, `409` reload recovery | Adds `Branch Access` row action + `Branch Admin` role warning in `UserEditor` |
| `mobile-react` `UserPermissionsForm` | `mobile-react/src/platform/administration/presentation/users/components/UserPermissionsForm.tsx` | Shared `AppModal`, `AppForm`, `DiscardChangesDialog`, `409` reload recovery | Adds `Branch Access` row action + `Branch Admin` role warning in `ManagedUserForm` |

## 4. Reuse and composition contract

| Need | Existing reusable component/source | Decision | Exact use or extension |
| --- | --- | --- | --- |
| Domain & context contracts | `BuildingBlocks.Domain`, `BuildingBlocks.Context` | Extend | Add `IBranchScoped`, `IOptionalBranchScoped`, `BranchScopeViolationException`, `BranchScopeSnapshot`, `ICurrentBranchScope`, `ICurrentBranchScopeAccessor`, `IUserBranchScopeResolver` |
| Realtime audience | `RealtimeAudience`, `GeneralHub`, `SignalRRealtimeEntityPublisher` | Extend | Add `BranchPermission` audience kind and branch-scoped SignalR groups |
| Web editor | `web-angular/src/app/shared/ui/public-api.ts` | Reuse | Compose `DialogPanel`, `FormContainer`, `OptionSelect`/`MultiReferenceField`, `FormCloseGuard`, `FeedbackState` |
| Mobile editor | `mobile-react/src/shared/components/` | Reuse | Compose `AppModal`, `AppForm`, `AppSelectField`, `DiscardChangesDialog`, `AppStateView` |

## 5. Screen and workspace contract

| Surface | Required / Deferred / Excluded | Layout/workspace | Primary user actions |
| --- | --- | --- | --- |
| Users row action (`Branch Access`) | `Required` on Web and Mobile | Dialog/modal opened per eligible company user | Switch `AllBranches` / `SelectedBranches`, select active branches, save with `expectedRevision`, reload on `409` |
| `Branch Admin` role prompt | `Required` on Web and Mobile | Inline informational alert inside `UserEditor` / `ManagedUserForm` when `Branch Admin` is selected | Reminds administrator to configure branch access separately without altering scope |
| Tree/Report/Import/Export/Chart | `Excluded` | N/A | N/A |

## 6. Typed transport and server criteria

| Concern | Exact contract |
| --- | --- |
| API route | `GET /api/v1/user-branch-access/{userId}`, `PUT /api/v1/user-branch-access/{userId}` (`UserBranchAccessController`, `[TenantMember]`) |
| Permissions | `UserBranchAccess:View`, `UserBranchAccess:Edit` (in `PlatformPermissions.TenantAdministration`) |
| Seeded role | `PlatformRoleNames.BranchAdmin` (`"Branch Admin"`, `IsSystem = true`) — business permissions + `Branches:View`, excluding tenant/company platform admin permissions |
| Persistence | `platform.UserBranchAccesses` (unique `(TenantId, CompanyId, UserId)`, `Mode`, `Revision`, `RowVersion`) + `platform.UserBranchAccessBranches` (unique `(UserBranchAccessId, BranchId)`) |
| Server enforcement | `IBranchScoped` / `IOptionalBranchScoped` + `ICurrentBranchScope` + `IUserBranchScopeResolver` (cached singleton, invalidated on save) + EF named query filters (`BranchFilter`) + fail-closed `SaveChanges` guard (`BranchScopeViolationException` -> HTTP `403`) + Realtime branch-permission groups |
| `BranchId = null` rule (`D-014`) | Completely hidden on reads and forbidden on writes for `SelectedBranches` users |

## 7. Create, edit, view, and lifecycle contract

| Journey/action | Entry state | User interaction | Server action/state change | Result/read-only behavior |
| --- | --- | --- | --- | --- |
| View branch access | Authorized (`UserBranchAccess:View`) | Open Branch Access dialog from Users | Reads `UserBranchAccess` (`AllBranches`, `Revision = 0` default if none) + active company branches | Displays current mode, selected branches, revision |
| Save `AllBranches` | Authorized (`UserBranchAccess:Edit`) | Select `AllBranches` and Save | Validates `expectedRevision`, clears branch rows, increments revision if changed, audits, invalidates cache | `204 No Content`; user accesses all company branches |
| Save `SelectedBranches` | Authorized (`UserBranchAccess:Edit`) | Select `SelectedBranches`, choose >= 1 active branch, Save | Validates active same-company branches and `expectedRevision`, replaces rows, audits, invalidates cache | `204 No Content`; restricted scope enforced immediately |
| Conflict | Stale `expectedRevision` | Save concurrent edit | Rejects stale revision | `409 Conflict`; UI preserves draft and offers Reload |

## 8. UX states, permissions, offline, and mock data

| Concern | Contract |
| --- | --- |
| Loading / empty / error / retry | Shared feedback states for loading user scope, zero active branches warning, retryable errors |
| Permission / forbidden / read-only | `UserBranchAccess:View` gates open; `UserBranchAccess:Edit` + writable session gates save; server enforces `403` |
| Unsaved changes / conflict | `FormCloseGuard` (Web) and `DiscardChangesDialog` (Mobile); `409` offers explicit reload |
| Offline / mock data | Online authoritative only; no fake scope/branch ids |

## 9. Concurrency, transactions, and consistency

Uses SQL Server `sp_getapplock` (`user-branch-access:{userId}`), unique index `(TenantId, CompanyId, UserId)`, monotonic `Revision`, `RowVersion` concurrency token, atomic `SecurityAuditEvent` (`UserBranchAccessUpdated`), and immediate `IUserBranchScopeResolver.Invalidate` after commit.

## 10. i18n, RTL, accessibility, and responsive behavior

All visible Web and Mobile strings use EN/AR translation keys (`userBranchAccess.*`, `BranchAdmin` labels) with RTL support, keyboard access, and compact/wide responsive verification (`390×844`, `900×640`, `1440×900`).

## 11. Vertical execution ledger (strict one-active-step gate)

| Order | Stage | Status | Entry gate | Required evidence / exit gate | Evidence path |
| ---: | --- | --- | --- | --- | --- |
| 1 | API | Closed | `D-014`, `D-015`, `Check-Planning.ps1` pass | `dotnet build` (`0` errors), `Test-ErpModuleModelDrift` (`9` modules), `BranchScopeArchitectureTests`, Platform `408/408`, HR `152/152`, ReferenceData `141/141`, Integration `195/195` (`3` opt-in skips) | Stage 2A & Release rebuild |
| 2 | Web | Closed | API verified | Users Branch Access editor + `Branch Admin` prompt + `209/209` test files (`1,091` tests) + `build` (`588.69 kB`) + `verify-users-browser.mjs` (`en/390`, `en/1440`, `ar/390`, `ar/1440`) | `web-angular/src/app/platform/users/` |
| 3 | Mobile | Closed | Web verified | Users Branch Access modal + `Branch Admin` prompt + `typecheck`/`lint`/`architecture`/`contracts`/`i18n`/`company-catalog`/`foundation`/`release` + `211/211` suites (`646` tests) | `mobile-react/src/platform/administration/presentation/users/` |
| 4 | Integrated live verification | Closed | Web + Mobile verified | All S2 cross-module & client parity checks passing (`company-ui-catalog.json` rebuilt into Release API) | Combined receipts |
| 5 | Documentation and closure | Closed | Integrated verification | Canonical docs, `DEF-018`, `Check-Planning.ps1`, `Generate-Documentation.ps1 -Check` | Plan & module books |

**Next-step rule:** S2 (`platform-user-branch-access`) is closed. No further child step is active under `platform-branch-ownership`.

## 12. Verification contract

| Layer | Required evidence/test | Critical scenario | Result |
| --- | --- | --- | --- |
| Architecture | `BranchScopeArchitectureTests` | Every entity with `BranchId` implements `IBranchScoped` or `IOptionalBranchScoped` | Pass (`ArchitectureTests` `74/75`; sole unrelated failure `MigrationScript_WhatIf` due to missing `pwsh`) |
| Platform | `UserBranchAccessTests` | Aggregate invariants, `D-009` default, `409` conflict, cache invalidation, `Branch Admin` seeding, Realtime isolation, `BeginBranchScope` | Pass (`Platform.Tests` `408/408`) |
| HR | `BranchScopeEnforcementTests` | Direct + owner-derived filters (`Division`, `Employee`), `D-014` `BranchId = null` hidden/blocked, cross-branch transfer guard | Pass (`HR.Tests` `152/152`) |
| ReferenceData | `BranchAddressScopeTests` | Scoped reads and fail-closed writes on `BranchAddress` | Pass (`ReferenceData.Tests` `141/141`) |
| Integration | `IntegrationTests` | Embedded `company-ui-catalog.json` & EF migrations across `9` modules (`Test-ErpModuleModelDrift` Exit `0`) | Pass (`195/195`, `3` opt-in browser skips) |
| Web / Mobile | `npm run check` + EN/AR browser checks | Editor, `Branch Admin` prompt, `409` conflict reload, permissions parity | Pass (`web-angular` `209/209` files, `1,091` tests, `verify-users-browser.mjs` `4/4`; `mobile-react` `211/211` suites, `646` tests) |

## 13. Child exit gate

- [x] Contract version is current and UI Pattern Gate passes.
- [x] `IBranchScoped` / `IOptionalBranchScoped` architecture test passes across all domain modules.
- [x] `D-014` (`BranchId = null` hidden & write-blocked) verified across HR entities.
- [x] `Branch Admin` role seeding excludes platform administration permissions.
- [x] Realtime branch-permission isolation verified.
- [x] `web-angular` and `mobile-react` editors verified (`web-next` untouched per `D-011`).
- [x] Documentation, planning, and model-drift checks pass.

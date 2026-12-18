# Company admin parity: implementation sequence

**Goal:** Port every company-admin screen from web-next to web-angular, and close the remaining gaps on mobile-react, so that both clients have the same screens (client parity rule). Also move Branches out of HR and into Administration.
**Authority:** D50 (phase opened, Users first) and D51 (Branches move added).
**Reference source:** web-next. It is cancelled and is used only as the reference for porting.
**Method:** One active feature at a time, using the same rules as Super Admin (SUPER_ADMIN_PARITY_2026-11-05.md):
- feature-owned Angular folders that use the shared controls;
- Signal Forms;
- typed services;
- the existing API and permissions.

A screen is closed only when all of these pass on both clients:
- the browser check in EN and AR, at compact and wide widths;
- the full Angular check;
- the mobile check (`npm run check`).

## Entry point

Company users reach these screens from the **Administration** card in the Modules launcher, as in web-next (`tenantAdministrationLauncher.ts`). Inside the card there is one tile per screen the user is allowed to see.
- **Angular:** `platform/modules/presentation/administration-module.ts`. Each new screen adds its tile here.
- **Mobile:** `administration-launcher.ts`.
- **Angular sidebar:** each screen also appears in the System Administration group.

## Inventory and order

Status codes:
- **Done:** verified on that client.
- **Exists:** present on that client, but parity with web-next not yet confirmed.
- **Missing:** not on that client yet.

| # | Screen | web-next source | Angular | Mobile | Work |
| --- | --- | --- | --- | --- | --- |
| 1 | Users | `platform/auth/users` | Done (D50) | Lifecycle commands and filter implemented | Native acceptance remains open (PROD-026) |
| 2 | Invitations | `administration/(platform)/invitations` | Implemented; fixture browser workflows passed | Exists | Confirm remaining cross-client acceptance |
| 3 | Roles + role permissions (`manage-role-permissions/[id]`) | `administration/(platform)/roles` | Implemented; six fixture browser workflows passed | Exists | Remaining full responsive and native parity acceptance |
| 4 | **Branches (moved from HR)** | `basic-data/organizational-structure/(hr)/branches` (`D-011` excluded from edits) | Phase B2 / S1 complete (`src/app/platform/branches/`, `/api/v1/branches`, `Branches:*`); `207` files / `1,087` tests; six fixture cases passed | Phase B2 / S1 complete (`src/platform/tenant-administration/branches/`, `useBranchLookup`); `206` suites / `640` tests | S1 / Phase B2 closed (`FOLLOW-035` closed); hosted/native acceptance remains under `PROD-026`; S2 (`UserBranchAccess`) tracked in `platform-branch-ownership` |
| 5 | Settings tabs: company UI texts, offline operations, company geography, localization messages, error-log settings | `platform/settings/PlatformSettingsPage.tsx` | Tabs implemented; six expanded fixture cases and 12 Language and Translation regressions passed | Exists | Native acceptance remains open |
| 6 | Email templates | `administration/(platform)/email-templates` | Implemented; six production-bundle fixture journeys passed | Exists, read-only by design | Remaining visual, hosted and native acceptance |
| 7 | Message logs | `administration/(platform)/message-logs` | Implemented; six production-bundle fixture journeys passed | Implemented; full gate passed | Device, hosted and full visual acceptance remain open |
| 8 | Company audit trail and error logs | `advanced-tools/audit-trail`, `advanced-tools/error-logs` | Implemented by reusing the existing owners; eight EN/AR browser cases passed | Exists | Retain physical, hosted and complete visual acceptance |
| 9 | Address types | `basic-data/(reference-data)/address-types` | Five Angular views implemented; six production-bundle fixture cases passed | Exists | Hosted and native acceptance remain open (`PROD-026`) |
| 10 | File manager | `(platform)/files` | Implemented; six production-bundle fixture journeys passed | Exists (Extras) | Remaining hosted and native acceptance (`PROD-005`, `PROD-026`) |
| 11 | Tenant Crystal reports | `administration/(reporting)/crystal-reports` | Implemented; six production-bundle fixture journeys passed | Excluded (web-only, matching D48) | Remaining hosted/provider acceptance (PROD-004, PROD-025) |
| 12 | Final review | All of the above | | | Compare every field, action, permission and view on both clients; rerun all gates |

## Implementation evidence â€” first increment

### Mobile Users

- The existing status filter includes an **Include archived users** option. The active-only list still uses `users/getAll`. Including archived accounts uses `users/getPage` with `includeArchived=true`; the application use case assembles the scoped pages for the existing shared local search, Table, Cards and statistics. The fetch stops between pages when the query is cancelled.
- Table and Cards use `ManagedUserActions` for both lifecycle commands. `Users:Archive` and `Users:Restore` are checked independently, and lifecycle actions are unavailable on the actor's own account or in read-only sessions. Archived accounts have a distinct status. Archive uses the shared `AppForm` and `AppTextField` with a required reason of up to 1,000 characters. Restore uses the shared `ConfirmationDialog`. Both invalidate the Users queries on success.
- The existing Platform routes, payloads and permission grants stay authoritative. No API, schema or dependency change. Native visual and accessibility acceptance remains open under PROD-026.

### Angular Invitations

- `/administration/invitations` is a lazy company route with the same read grant for the route, System Administration entry and Administration launcher tile. Creation additionally checks Users:View and Roles:View for the existing assignment lookups. Resend and revoke check separate grants. Accepted/revoked invitations are filtered out, matching the web-next pending and expired list.
- The Users collection and editor were reviewed for reuse of `PageHeader`, `MyDataGrid`, `DialogPanel`, `FormContainer`, shared reference fields, `FormCloseGuard` and `ConfirmationDialog`. Invitations reuse the Users role/company lookups, identity validation and field error mapping. The typed Invitation service owns the existing API calls and uses browser CSRF protection. Sending an invitation collects identity and access assignment; the recipient sets their own password.
- Browser fixture `web-angular/scripts/verify-company-invitations-browser.mjs` passed launcher navigation, shared Grid, invalid submission, role/company selection, send, resend and revoke in EN/AR at 390Ã—844, 900Ã—640 and 1440Ã—900. The compact title was measured for clipping. The Platform module context now selects Administration for registered Administration tile paths, and the compact shared toolbar gives the title the space used by the product mark. The Angular Users fixture passed EN/AR at 390 and 1440 after these changes. Hosted delivery, native Invitations parity and the complete visual/keyboard acceptance matrix are still open.

Health check, API endpoints and Hangfire already exist on both clients. They need no further work in this phase.

## Roles and user company permissions

- The Angular Administration launcher and sidebar expose the Roles list under `Roles:View`. The list composes the shared PageHeader, MyDataGrid, DialogPanel, Signal Forms fields, confirmation and unsaved navigation. Create, edit and archive/restore use the existing grants separately. System roles remain view-only.
- Role permission management checks `RolePermissions:View` and `RolePermissions:Edit` independently. The Users Grid and Cards link eligible accounts to the user permission editor under `UserPermissions:View`. Direct grants are scoped to the current company, are shown separately from inherited access, and are saved with `expectedRevision`. A conflict preserves the draft until the user confirms a reload.
- `web-angular/scripts/verify-company-roles-browser.mjs` passed create, rename, archive, restore, system-role read-only, role claim changes and revision conflict recovery in EN/AR at 390Ã—844, 900Ã—640 and 1440Ã—900. Mobile roles existed before this increment. Native acceptance and the complete visual/keyboard matrix remain open.

## Company Settings

- Settings keeps Appearance and shows independent authorized panels for company UI texts, offline operations, operating countries, localization messages and Super Admin retention. System UI texts stay on the separate Language and Translation route. Shared ContentTabs and UnsavedChanges guard panel switches.
- Company UI texts reuse the existing paged translation collection, Signal Forms editor, placeholder validation and revision checks with a separate company API scope. Default language has its own permission.
- Geography validates the default and registration countries against the selected operating countries. Offline policy preserves unknown server capabilities on ordinary saves, constrains edits to supported modes, and submits the server row version. Localization messages uses the existing culture dictionary and update endpoint, with MyDataGrid search and the shared form dialog.
- `web-angular/scripts/verify-company-settings-browser.mjs` passed per-tab company visibility, default language update, company text edit/reset, offline policy update, operating-country default update and localization message edit in EN/AR at 390Ã—844, 900Ã—640 and 1440Ã—900. The standalone Language and Translation suite passed 12 EN/AR and light/dark cases. Native rendering remains open.

## Branches: move from HR to Administration

### Current state (verified 2026-11-13)

**API**
- The HR module owns `Branch` (`api/Modules/HR/.../OrganizationalStructure/Entities/Branch.cs`, `hr` schema).
- Branch fields: code, Arabic and English names, time zone, opened and closed dates, email, phone, HQ flag, active flag, and a manager (an HR `Employee`).
- Branch links to departments and employees through EF navigations.
- Other HR entities point at it by `BranchId`:
  - `Department` and `EmployeeAssignment`;
  - `AttendanceDevice`;
  - `JobRequisition`, `JobOpening` and `JobOffer`;
  - `WorkforcePlan`, `WorkforceBudget` and `PositionEnvelope`.
- **ReferenceData** already uses a scalar `BranchId` only (`BranchAddress`), not an EF link.
- **Endpoint:** the shared `api/v1/organizational-structure/{resource}`, with `resource = branches`.
- **Permissions:** `OrganizationalStructure:*`, plus `[TenantMember]`.

**Clients**
- web-next and mobile show Branches under HR Basic Data â†’ Organizational structure.
- Angular has no Branches screen.

### Phase B1: move the screen (no API change)

- **Angular:**
  - add a Branches feature at `/administration/branches`;
  - add a Branches tile on the Administration card and in the System Administration sidebar group;
  - build it with grid and cards, create/edit/view dialog, close and reopen, and set HQ.
  - The fields and rules come from the HR branch form in web-next.
  - Verified API gap (FOLLOW-035): the current controller has archive/restore for record visibility and edit for headquarters assignment. The domain's operational `Close(DateOnly)` and `Reopen()` methods have no command or endpoint in this controller. B1 shows the closed date and preserves operational state. Operational close/reopen requires a separately scoped API change; archive/restore retains its existing semantics.
- **Mobile:**
  - add the same route under `administration/`;
  - add an Administration launcher entry;
  - remove Branches from the HR organizational-structure menu;
  - keep a redirect from the old path.
- **Access:** keep the existing endpoint and the `OrganizationalStructure:*` permissions.
  - **Verified limit:** these permissions belong to the HR `basic-data` submodule (`HrModuleDefinition.cs`). Submodules default to `PermissionAccessMode.TenantEntitlement` (`ModuleDefinition.cs`), and `PermissionAuthorizationHandler` enforces that.
  - So after B1, Branches still works only for tenants entitled to HR basic data. A tenant without HR sees the tile hidden and gets 403 from the API.
  - B1 moves where the screen is shown. It does not make branches independent of HR.
- **Evidence:** `web-angular/scripts/verify-company-branches-browser.mjs` passed the launcher, Grid/Cards, required fields, create/edit with manager preservation, archive and restore for EN/AR at 390Ã—844, 900Ã—640 and 1440Ã—900. Angular full gate passed with 1,075 tests. Mobile full gate passed with 633 tests, including the launcher permission/entitlement regression. Native rendering and operational close/reopen remain open.

### Phase B2: move ownership to Platform (Completed 2026-12-18 — Slice S1)

Implemented per `documentation/plans/business/platform-branch-ownership/PLAN.md` and `ADR-009` (`FOLLOW-035` closed):
- **API:** `Platform` owns `platform.Branches`, `Branch` entity, `BranchesController` (`/api/v1/branches`, including `/lookup`, `/bulk`, `/restore`, `/close`, `/reopen`), `PlatformPermissions.Branches` (`Branches:{View,Create,Edit,Archive,Restore}`), `IBranchDirectory` + `BranchArchivedEvent`/`BranchRestoredEvent` in `Platform.Contracts`. `HR` removed `Branch` entity/EF config and `'branches'` resource, added `hr.BranchManagerAssignments`, replaced four EF navigations with scalar `BranchId` + `IBranchDirectory`, and applied zero-drift EF migrations (`MoveBranchesToPlatform` in Platform and HR; `Test-ErpModuleModelDrift` Exit 0 on all 9 modules; `1,392` passing tests across 12 assemblies with 3 opt-in browser skips and 1 known `pwsh`-missing `MigrationScript_WhatIf` architecture test).
- **Angular:** Moved to `web-angular/src/app/platform/branches/` on `/api/v1/branches` and `Branches:*` without HR entitlement; `npm run check` (`207` files / `1,087` tests + production build) and `verify-company-branches-browser.mjs` (`6/6` EN/AR viewports) passed.
- **Mobile:** Implemented `mobile-react/src/platform/tenant-administration/branches/` (`BranchesScreen`, `useBranchLookup`), updated `administration-launcher.ts`, `route-manifest.ts`, `MOBILE_API_COMPATIBILITY_MATRIX.json` (`92` routes / `38` endpoints / `264` members), and removed `'branches'` from HR `organizational-structure`; `npm run check` passed (`206` suites / `640` tests, `check:i18n`, `check:company-catalog`).
- **Exclusions:** `web-next/` was NOT modified per `D-011`. Native physical/hosted acceptance remains open under `PROD-026`.

## Address Types and File Manager

- **Address Types:** `web-angular/src/app/modules/reference-data/geographical-information/address-types/` implements five Angular views (including the `TenantReportView` entity report consumer from `modules/reporting/tenant-reports/`). `web-angular/scripts/verify-company-address-types-browser.mjs` passed 6 production-bundle fixture cases (EN and AR at `390×844`, `844×390`, and `1440×900`).
- **File Manager:** `/files` in `web-angular/src/app/platform/file-manager/` (`FileManagerPage`, `FileWorkspace`, `FileManagerService`) implements list, preview, download, upload, delete, group filtering, and read-only enforcement. `web-angular/scripts/verify-company-files-browser.mjs` passed 6 production-bundle fixture journeys (EN and AR at `390×844`, `844×390`, and `1440×900`).
- **Cross-client verification:** Full `web-angular` `npm run check` passed (`205` test files / `1,078` unit tests + production build), and full `mobile-react` `npm run check` passed (`203` suites / `636` tests). Hosted/native acceptance remains open under `PROD-005` and `PROD-026`.

## Tenant Crystal Reports

- `/administration/crystal-reports` is implemented in `web-angular/src/app/modules/reporting/tenant-reports/` (`TenantCrystalReportManagerPage`, `TenantCrystalReportManagerState`, `TenantCrystalReportManagerService`, Create/Import/Detail dialogs, and `policy.public-api.ts` grants/capabilities/guard) and wired into the Administration launcher and System Administration navigation.
- Mobile is intentionally excluded (`web-only`, matching `D48` for the Global Crystal Template Manager).
- `web-angular/scripts/verify-company-crystal-reports-browser.mjs` passed 6 production-bundle fixture journeys (EN and AR at `390×844`, `844×390`, and `1440×900`) covering launcher navigation, validation, create/upload, import candidate, entity filter, Overview download, Versions upload/revalidate/publish, Permissions `409` conflict reload + save, archive, and read-only mode.
- Full `web-angular` `npm run check` passed (`207` test files / `1,086` unit tests + production build `588.69 kB` initial).

## Next step

Items 1–11 are implemented and locally verified (with Item 11 implemented on `web-angular` only and Mobile intentionally excluded, matching D48). Next is **Item 12 (Final review)**. Company Audit and Error Logs reuse their existing Angular owners through route scope providers; both company controllers expose GET reads, while the system-only advanced POST query/export endpoints stay on the Super Admin transport. Native and hosted acceptance remain tracked under `PROD-004`, `PROD-005`, `PROD-025`, and `PROD-026`.

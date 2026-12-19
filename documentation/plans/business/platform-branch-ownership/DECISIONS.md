# Platform branch ownership — Decision Log

## Decided

| ID | Date | Decision | Source |
| --- | --- | --- | --- |
| D-001 | 2026-11-12 | Branch is a Platform master (`platform.Branches`). HR, ReferenceData, Accounting, PointOfSale, Inventory and EInvoicing reference it by scalar `BranchId`. Supersedes E-031/DRIFT-005 (accounting-core-gl), F-04 (accounting-ledger-setup) and E-006 (education-module) at S1 closure. CostCenter stays in HR. Recorded as ADR-009. | User 2026-11-12 |
| D-002 | 2026-11-12 | No data migration, backfill, coexistence or data rollback: `hr.Branches` is dropped and `platform.Branches` created directly (pre-production, DEC-ZE-11). | User 2026-11-12 |
| D-003 | 2026-11-12 | The HR branch-manager designation (`ManagerId` → Employee) is not a Platform fact. HR keeps it as an HR-owned record keyed by `BranchId`. | Ownership rule: Platform does not know employees |
| D-004 | 2026-11-12 | "Branch Manager" means branch-restricted permissions. Restriction comes from a Platform `UserBranchAccess` aggregate (AllBranches or SelectedBranches per user and company), enforced server-side. A seeded role bundle provides the actions; the role name never implies the restriction (PERMISSION_MODEL.md). | User 2026-11-12 |
| D-005 | 2026-11-12 | Branch scope is resolved server-side per request and cached with invalidation on change; it is not embedded in the access token (keeps DEF-018 note). | DEF-018; ADR-006 |
| D-006 | 2026-11-12 | ADR and plan precede runtime work. | User 2026-11-12 |
| D-007 | 2026-11-12 | The tenant administrator assigns branch access: each Branch Admin user gets one or more branches per company. `UserBranchAccess:View/Edit` belong to tenant administration. | User 2026-11-12 |
| D-008 | 2026-11-12 | Branch scope is automatic for all operations. Every entity that carries a `BranchId`, directly or through its owner (Division via Department, Employee via active EmployeeAssignment, child rows via their aggregate root), is branch-scoped by default through the shared mechanism, in every module. Opting an entity out requires a documented reason in its owning book. Resolves OD-4: existing HR resources are in S2, not deferred. | User 2026-11-12 |
| D-009 | 2026-11-12 | Users with no branch assignment keep AllBranches. Resolves OD-5. | User 2026-11-12 |
| D-010 | 2026-11-12 | Seeded role "Branch Admin / مدير فرع": company administration actions over business data, excluding tenant/company platform administration (users, roles, branch create/archive, company settings, module entitlements, branch access). Resolves OD-3 as a tenant role template; exact permission list confirmed in S2 Phase 00. | User 2026-11-12 ("admin branch"); bundle content is an ASSUMPTION |
| D-011 | 2026-11-12 | Active clients are web-angular and mobile-react only; web-next is being retired and receives no changes (its HR branch screens may stop working after S1, accepted). The Branches workspace is built on web-angular; mobile-react switches its branch lookups to the Platform endpoint. Branch management leaves HR organizational structure on both clients (see D-012). Resolves OD-1. | User 2026-11-12 |
| D-012 | 2026-11-12 | Client parity: every screen exists on both web-angular and mobile-react, and every change to a screen lands on both in the same feature. Nothing is Deferred for mobile only. For this plan: the Branches workspace and the user Branch Access editor are Required on both clients; the mobile `BranchesScreen` moves from `hr/basic-data/organizational-structure` to `modules/platform`. Recorded exception: the Super Admin Global Crystal template manager is web-only (`web-angular-migration` D48). | User 2026-11-12 |
| D-013 | 2026-11-12 | web-next is the read-only reference for the migration: when a screen is missing in web-angular, its web-next version is studied first (fields, columns, validation, actions, views, import, journeys) and ported, then improved only where a decision says so. web-next code is never changed (D-011). Each UI Pattern Gate row names the web-next source it ports. | User 2026-11-12 |
| D-014 | 2026-12-18 | For branch-restricted users (`Mode = SelectedBranches`), company-level records with `BranchId = null` (e.g. centralized departments, unassigned devices/envelopes/budget lines) are **completely hidden** on reads and forbidden on writes (`BranchScopeViolationException`). Only `AllBranches` users can view or modify `BranchId = null` records. Resolves OD-2. | User 2026-12-18 |
| D-015 | 2026-12-18 | `web-angular` already owns `/administration/users` (`src/app/platform/users/`, D50) and `mobile-react` owns `src/platform/administration/presentation/users/`. The User Branch Access editor attaches directly to Users on both clients (`web-next` excluded per D-011). Resolves OD-6. | User 2026-12-18 |

## Open (block the named slice)

| ID | Question | Recommendation | Blocks |
| --- | --- | --- | --- |
| — | None — all S1 and S2 blockers resolved. | — | — |


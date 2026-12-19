# Platform branch ownership and branch-restricted access — Master plan

## 0. Plan metadata
| Field | Value |
| --- | --- |
| Plan ID | platform-branch-ownership |
| Owning module | Platform |
| Status | Closed |
| Planning method version | 2.0 |
| Last reviewed | 2026-12-19 |
| Related | ADR-009; `zatca-einvoicing` (planned, consumes Branch); DEF-018 (reopened by S2) |

Authorization: the requester decided that Branch belongs to Platform, that a Branch Manager capability means branch-restricted permissions, and that ADR and plan come before code. Pre-production with no real data (D-002). Runtime work waits for the gates of the exact slice below.

## 1. Exact scope
| Slice | Feature ID | Decision | Boundary |
| --- | --- | --- | --- |
| S1 Branch master in Platform | platform-branches | Single feature | Move the Branch aggregate, its lifecycle and headquarters rule to Platform; remove it from HR; switch every consumer to `IBranchDirectory`. |
| S2 Branch-restricted access | platform-user-branch-access | Single feature | `UserBranchAccess` assigned by the tenant administrator, server-side branch scope applied automatically to every branch-bearing entity in all modules (D-008), seeded Branch Admin role bundle, Angular editor. |

Required: S1 and S2 as above. Deferred: none (D-012 client parity). Excluded: CostCenter move, branch hierarchy/regions, branch-level fiscal settings (owned by EInvoicing/Accounting), branch identity in the access token.

## 2. Current owner and relationship
See EVIDENCE.md E-001…E-012. Branch is one resource of the generic HR organizational-structure management; four HR entities navigate to it and four hold scalar ids; ReferenceData links addresses by scalar id. Platform already owns Tenant, Company and direct per-company user grants, which is the pattern S2 reuses.

## 3. Domain and rules
### S1 — Platform `Branch`
- Fields: BranchCode (upper-case, ≤50), NameEn/NameAr (≤200), TimeZoneId, OpenedOn, ClosedOn, Email, Phone, IsHeadquarters, IsActive; company-scoped (`CompanyAuditableEntity`), soft archive/restore like the current HR behaviour.
- Invariants: unique (Tenant, Company, BranchCode/NameEn/NameAr); one active headquarters per company; ClosedOn ≥ OpenedOn; archive blocked while it is the only active headquarters.
- Contracts: `IBranchDirectory` (exists/active check, lookup by ids, list active for a company) and `BranchArchived`/`BranchRestored` integration events for consumers that cache names.
- HR: delete `Branch` entity/configuration and the `branches` resource; replace the four navigations with scalar `BranchId`; validate with `IBranchDirectory` on writes; resolve names in projections by batch lookup; add `BranchManagerAssignment` (BranchId, EmployeeId) owned by HR (D-003).
- Permissions (Platform, bilingual): `Branches:View` عرض الفروع, `Branches:Create` إضافة فرع, `Branches:Edit` تعديل فرع, `Branches:Archive` أرشفة فرع, `Branches:Restore` استعادة فرع. `OrganizationalStructure:*` no longer covers branches.
- Migrations: Platform creates `platform.Branches`; HR drops FKs and `hr.Branches` (no data, D-002).

### S2 — `UserBranchAccess`
- Aggregate per (Tenant, Company, UserId): Mode = AllBranches | SelectedBranches, set of BranchIds, monotonic revision, row version, atomic audit (same shape as direct user grants).
- Scope service: `ICurrentBranchScope` in BuildingBlocks.Context returns AllBranches or the allowed set for the current actor; resolved by Platform, cached per user/company, invalidated on change; jobs receive the scope explicitly with tenant/company/actor.
- Enforcement for branch-scoped resources (`IBranchScoped` / `IOptionalBranchScoped`): EF query filter on reads, fail-closed guard on writes (target BranchId must be allowed), same filter in exports/reports/realtime. Company-level records (`BranchId = null`) are completely hidden from restricted users on reads and forbidden on writes (`D-014`).
- Assignment: the tenant administrator sets each user's branches per company (D-007); users without an assignment keep AllBranches (D-009).
- Automatic coverage (D-008): the shared filter and write guard apply to every entity with a direct or owner-derived `BranchId`. Current list from EVIDENCE E-004/E-005: HR Department (nullable), Division (via Department), EmployeeAssignment, Employee (via active assignment), JobRequisition, JobOpening, JobOffer, AttendanceDevice, PositionEnvelope, WorkforceBudget; ReferenceData BranchAddress; Platform Branch itself (a restricted user sees only their branches); EInvoicing EGS units and tax documents when built. An architecture test fails when a new entity carries `BranchId` without the marker or a documented opt-out.
- Cross-branch actions (e.g. employee transfer) are allowed only when both source and target branches are in scope.
- Role: seeded "Branch Admin / مدير فرع" tenant role template (D-010); assigning it does not change scope; the user editor prompts the administrator to set branch access.
- Permissions: `UserBranchAccess:View` عرض فروع المستخدم, `UserBranchAccess:Edit` تعديل فروع المستخدم, granted to tenant administration (D-007).

## 4. Clients
| Screen | Platform | Status | Pattern source |
| --- | --- | --- | --- |
| Branches workspace (list, create, edit, archive/restore) | web-angular | Required | Ports `web-next/src/modules/hr/basic-data/organizational-structure/management` (D-013, E-018); Angular structure from `web-angular/src/app/modules/reference-data/geographical-information/states` |
| Branches workspace (list, create, edit, archive/restore) | mobile-react | Implemented & Verified (S1) | `mobile-react/src/platform/tenant-administration/branches/` (`useBranchLookup` consumed by HR Department & Workforce forms) |
| User → Branch access (mode switch + branch multi-select) | web-angular | Implemented & Verified (S2, D-015) | Row-action dialog from `/administration/users` (`src/app/platform/users/`) + `Branch Admin` role prompt in `UserEditor` |
| User → Branch access (mode switch + branch multi-select) | mobile-react | Implemented & Verified (S2, D-012, D-015) | Row-action modal from `mobile-react/src/platform/administration/presentation/users` + `Branch Admin` role prompt in `ManagedUserForm` |
| Branch lookups in HR forms (departments, attendance devices, workforce, recruitment) | mobile-react | Required | existing HR feature services |
| Branch lookups in HR forms | web-angular | Not applicable now: no HR screens on Angular yet (E-018); they use the Platform lookup when ported | — |
| Any change | web-next | Excluded (D-011); read-only reference for ports (D-013) | — |

Each screen needs its UI Pattern Gate row in the feature contract before runtime work.

## 5. Feature Decomposition Gate
| Slice | Decision | Feature ID | Screen/Workflow Contract | Boundary |
| --- | --- | --- | --- | --- |
| S1 | Single feature | platform-branches | decomposition/platform-branches.md | Branch master move and consumer switch. |
| S2 | Single feature | platform-user-branch-access | decomposition/platform-user-branch-access.md | Access aggregate, scope enforcement, role bundle. |

**ACTIVE_FEATURE_STEP:** None
| Order | Feature ID | Status | Contract |
| --- | --- | --- | --- |
| 1 | platform-branches | Closed | decomposition/platform-branches.md |
| 2 | platform-user-branch-access | Closed | decomposition/platform-user-branch-access.md |

## 6. Gates
| Gate | S1 | S2 |
| --- | --- | --- |
| G0 Scope & ownership | Pass: one owner (Platform), evidence E-001…E-016, R/D/E explicit | Pass: D-007, D-008, D-014, D-015 |
| G1 Business | Pass: lifecycle, Close/Reopen (`FOLLOW-035`), HQ invariant, `Branches:*` permission matrix | Pass: D-014 (`BranchId = null` hidden from restricted users); D-010 bundle list |
| G2 Architecture | Pass: Contracts-only (`IBranchDirectory`), no HR->Platform EF navigation (`SolutionStructureTests`), separate Platform/HR migrations | Pass: scope service, named EF filter + fail-closed write guard, cache invalidation, realtime groups |
| G3 Product/client | Pass: UI Pattern Gate v2.0 + `web-angular` (`207` files/`1,087` tests, Playwright `6/6`) + `mobile-react` (`206` suites/`640` tests); `web-next` excluded (`D-011`) | Pass: `web-angular` (`209/209` files, `1,091` tests, `build` `588.69 kB`, `verify-users-browser.mjs` `4/4`) + `mobile-react` (`211/211` suites, `646` tests, catalog `21 sources / 7670 keys`); `web-next` excluded (`D-011`) |
| G4 Delivery | Pass: Migration/backfill N/A (`D-002`); LocalDB clean apply (`IntegrationTests` 195/198, 3 opt-in browser skips), drift Exit 0 across 9 modules | Pass: `AddUserBranchAccess` migration, `dotnet build` (`0` errors), drift Exit `0` across `9` modules, Platform `408/408`, HR `152/152`, ReferenceData `141/141`, Integration `195/198` (`3` opt-in skips), `D-002` no backfill |

## 7. Verification
- S1: HR, ReferenceData and Platform test suites pass; `SolutionStructureTests` prove no HR→Platform EF navigation; headquarters rule tests; permission matrix tests for all five actions; Branches workspace passes the same journeys on web-angular and mobile-react; mobile-react lookups render Arabic/English names; no branch entry remains in HR organizational structure on either client; migrations applied on a fresh database.
- S2: a restricted user cannot list, read, create, edit, export or receive realtime events for a record of another branch (one test per path); stale revision returns 409; cache invalidation on access change; jobs honour the passed scope; AllBranches users unaffected; the Branch Access editor behaves the same on web-angular and mobile-react.

Execution order per feature: API → Web → Mobile → integrated verification → documentation/closure. A feature cannot close with a screen on one client only (D-012). At S1 closure update E-031/DRIFT-005, F-04, E-006 and the HR, Platform and ReferenceData module books in the same change.

## 8. Risks
| Risk | Mitigation | Owner/trigger |
| --- | --- | --- |
| HR projections lose branch names after removing navigations | Batch lookups through `IBranchDirectory`; regression tests on organizational-structure lists | S1 Phase 01 |
| A branch-scoped path forgets the filter | `IBranchScoped` marker + shared filter + architecture test listing every scoped entity | S2 Phase 01 |
| Automatic scope breaks HR journeys that legitimately span branches (transfers, company-wide reports) | Cross-branch actions require both branches in scope; company-wide reports require AllBranches; regression tests per HR journey | S2 Phase 01 |
| Scope cache serves stale access | Invalidate on `UserBranchAccess` save; short TTL fallback | S2 |
| Reconsidering D-002 after first customer data | DEC-ZE-11 review before first production go-live | Release owner |

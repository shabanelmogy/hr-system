# Platform branch ownership and branch-restricted access — Discovery

2026-11-12, ownership change plus new access capability. Requested by the repository owner while planning ZATCA e-invoicing (`EInvoicing` module), which needs a cross-module Branch master for issuing units (EGS).

## User decisions (2026-11-12)
- Branch becomes a Platform master next to Tenant and Company. HR becomes a consumer, not the owner.
- A new "Branch Manager" capability is required, meaning **permissions restricted to the user's own branch(es)**: the user sees and acts only on data of the branches assigned to them. This is an access scope, not only an HR designation.
- The repository is pre-production with no real data (DEC-ZE-11 in the ZATCA plan). Ownership and table changes are executed directly: no data copy, no backfill, no old/new table coexistence, no data rollback plan.
- Write the ADR and the plan first, then implement.
- The tenant administrator assigns each Branch Admin user to one or more branches, and the restriction applies automatically to every operation on branch-bearing data in all modules, not to a chosen subset.

## Discovery dimensions
Outcome: one Branch master usable by Accounting, PointOfSale, Inventory, EInvoicing and HR, and a server-enforced branch scope for restricted users.
Actors: tenant/company administrators maintain branches and user branch access; restricted users (e.g. branch managers) work inside their branches; HR keeps employees, departments and the HR branch-manager designation.
Source of truth: Platform `Branch` aggregate; Platform `UserBranchAccess` aggregate; HR owns only HR facts that reference `BranchId`.
Lifecycle: Branch create/edit/archive/restore, one active headquarters per company (existing rule); user access mode AllBranches or SelectedBranches with revision and audit.
Integration: synchronous read contract `IBranchDirectory` in Platform.Contracts; no cross-module EF navigation (ADR-005).
Clients: web-angular is the target for new management screens; web-next and mobile-react consume the new lookup endpoint.
Privacy/security: the branch scope is resolved server-side and never trusted from the client (ADR-006 principle extended to branch).
Volume: tens of branches per company; access sets per user are small.
Success: a restricted user cannot read or write a branch-scoped record outside their branches through any endpoint, job or export; all existing HR journeys keep working against the Platform branch.

Decided: users without a branch assignment keep AllBranches (D-009). ASSUMPTION: the Branch Admin permission bundle excludes tenant/company platform administration (D-010), confirmed in S2 Phase 00.

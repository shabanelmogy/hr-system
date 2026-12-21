# Accounting Chart of Accounts and Hierarchy — Cross-Platform Implementation Contract

Status: **Phase 01 API plus typed Web Phase 02 and Mobile Phase 03 implemented/static-verified; live Phase 06 closure remains pending.**

Plan: `accounting-core-gl` / `Slice 1 — Ledger setup spine` / child `ledger-setup-coa-hierarchy` (`1B`).

## 1. Scope, authority, and current/target boundary

This child owns the unified Account setup only. It covers the company-scoped parent/child tree, account detail, lifecycle, posting and currency policies, parent-derived numeric proposals and Required Web Excel import. Accounts preserve distinct `NameAr` and `NameEn` values in business data.

`AccountType` is currently a six-value compatibility field in the operational COA
contract. Slice 5 of the [Accounting Core GL master plan](../../../../plans/business/accounting-core-gl/PLAN.md) owns the additive company-scoped `AccountTypeDefinition` catalog and fixed `NatureCode` contract. It does not replace the Account parent/child tree or change posting rules. Account FK migration and Account-form selector migration remain gated by this COA child's compatibility review.

The Angular account import keeps the wide modal entry point and uses the
[shared spreadsheet preview](ledger-setup-coa-hierarchy-web.md#excel-import-reuse-review--2026-12-21)
for file selection, requirements, row diagnostics and record navigation.
The API remains authoritative for existing-code, hierarchy and currency checks. A
rejected batch remains visible in the dialog, with each returned diagnostic mapped
to its original worksheet row. This presentation correction preserves the existing
API and platform scope.

## 2. Existing-system relationship and closest reuse

The feature extends the existing Accounting Ledger Setup capability; it does not create
a new module or schema. API flow remains Controller → ISender → Handler → narrow port →
Infrastructure adapter. Fiscal Years is an architectural discipline reference only.

Web must reuse `web-next/src/shared/components/tree-view/SplitTreeView.tsx` and use
`web-next/src/modules/hr/basic-data/organizational-structure/management/components/tree-view/CostCenterTreeDiagram.tsx`
as the closest master/detail interaction reference: controlled selection, search,
detail/empty-detail panels, contextual child/edit actions and bounded detail pane.
No HR fields, permissions, move rules, ownership or domain logic are copied.

Mobile reuses `mobile-react/src/shared/components/tree-view/AppHierarchicalTree.tsx`.

## 3. Domain model and D-024 code baseline

`Account`: company-scoped code, bilingual names, parent/child hierarchy, optional parent,
`AllowPosting`, `ManualPostingPolicy`, `CurrencyPolicy`, optional specific Currency,
archive state, audit fields and RowVersion.

D-024 freezes account-code proposal semantics: the server suggests a company-wide,
non-hierarchical `parent-derived numeric code` value using the next reserved numeric suffix across active
and archived accounts. Archived codes stay reserved. The suggestion is editable, is
not a reservation, and never determines hierarchy. `ParentAccountId` plus
`ParentAccountId` plus AccountType and AllowPosting are the hierarchy authority. Concurrent callers may see the
same suggestion; the company unique DB key is race authority, one create wins, the
loser receives the stable duplicate conflict and refetches a fresh proposal.

Current API runtime exposes `GET /api/v1/accounts/code-proposal`; typed Web and Mobile
clients consume and preserve the proposal. Live API-backed acceptance remains a Phase 06 gate.

## 4. Business rules and lifecycle

- Company scope comes only from the trusted current actor.
- Parent/child hierarchy number and Account code are company-unique; archived Account codes
  remain reserved.
- A posting Account must have `AllowPosting=true`, a non-posting parent when it has a
  parent, and no children.
- A posting Account cannot accept a child; reparenting cannot create a cycle.
- Parent and specific Currency must be active same-company references.
- `SpecificCurrencyId` is required only for `SpecificCurrency` policy and forbidden otherwise.
- Used/referenced Accounts and referenced parent/child hierarchys cannot be archived.
- Protected updates/lifecycle use RowVersion; stale writers receive conflict/reload behavior.
- Account code is editable within validation/uniqueness rules and never hierarchy authority.

## 5. Read/query contract

Current Account reads include complete active tree, detail with RowVersion, active
lookup, and server-managed list/search/status/sort/paging with truthful
`PageResponse` metadata. Search field/operator and sort vocabularies are explicit and
ordering has a deterministic ID tie-break. Unified Account hierarchy continue to expose
deterministic ordered active/archived/all discovery. Clients must consume that server
truth rather than synthesize totals or treat current-page filtering as collection-wide
truth.

## 6. Persistence, API, and permissions

The current persistence owner is `acc.Accounts`. The removal migration drops the old
hierarchy-level table and foreign key. Current EF configuration has company-unique
numeric/code indexes plus same-company composite FKs for parent and specific Currency.

Canonical route family remains `/api/v1/accounts`: list, tree, lookup, detail,
Account create/update/archive/
restore. Target adds a typed read-only proposed-code endpoint/query under this family;
the exact client route constant must be one canonical route. Reads require
`Accounts:View`; mutations require
the exact resource `Create`, `Edit`, `Archive`, or `Restore` permission.

## 7. Web and Mobile product contract

Web `/finance/ledger-setup/accounts` becomes a focused typed master/detail tree
workspace with a secondary list view. There is no separate hierarchy-level route or
form.
The generic `LedgerSetupRecord` and resource-name renderer are explicitly not the
target architecture. Selecting a lightweight tree node fetches current detail before
view/edit/lifecycle actions. Create mode requests a D-024 proposal, allows editing it,
and never treats the proposal as hierarchy authority.

Mobile keeps the Accounts route only, uses typed runtime schemas,
`AppHierarchicalTree`, explicit detail/form journeys and online-authoritative writes.
It does not imitate a desktop split pane on narrow phones.

Writable Account forms on both clients expose the shared local
mock-data action when prerequisites are loaded. It fills a valid draft only, never
submits/persists or fabricates IDs, RowVersion, tenant/company, posting or auth state;
read-only/report/query-only surfaces are N/A.

## 8. Delivery phases and verification

Phase 00 freezes this contract and evidence. Phases 01–05 may refactor/extend API,
Web and Mobile. Phase 06 must verify the focused child against real runtime and record
`Verified` or `Not Verified`; static checks do not substitute for API-backed journeys.

Required critical evidence: D-024 proposal including archived reservations and race
behavior; hierarchy cycle/posting guards; RowVersion conflicts; truthful server list
metadata; Web SplitTreeView + Cost Center interaction reuse; Mobile tree/detail;
Accounts View/Create/Edit/Archive/Restore/read-only; EN/AR RTL; compact Web and phone/tablet Mobile.

## 9. Risks, current gaps, and safeguards

Current gaps are target-vs-current findings, not implemented claims:

- live API-backed Web/Mobile Phase 06 journey evidence remains pending;
- the umbrella generic Ledger Setup runtime remains for untouched sibling resources;
- release/customer education stays blocked until Phase 06 records `Verified`.

The full Accounting module was revalidated on 2026-09-23 with **66/66 tests PASS**;
this includes the focused COA page/proposal/query-validator/controller evidence first
closed in Phase 01. No schema change or feature migration was required.

Safeguards: no hierarchy from code, no client code generator, no sequence table unless
the master plan is reopened, no copied HR domain logic, no runtime claim before Phase 06.

## 10. Phase 00 handoff

Phase 00 authorized runtime work on 2026-09-22. API Phase 01 and typed Web/Mobile
Phase 02/03 implementation are recorded; Phase 06 remains the acceptance gate. `1B`
is **Queued** in the current human run until Fiscal Years and Currency close in
order. Existing source does not make it active. Completion of this child does not
imply Dimensions or umbrella Slice 1 completion.

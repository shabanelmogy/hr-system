# Accounting Chart of Accounts and Hierarchy — Next.js Implementation Contract

Status: **Phase 02 typed client implemented and focused/static-verified; live Phase 06 acceptance pending.**

## 1. Feature boundary

Own focused Web workflows for `/finance/ledger-setup/accounts` and
`/finance/ledger-setup/hierarchy-levels`. The target uses typed COA models/services/
hooks/components; the umbrella `LedgerSetupRecord`/resource renderer is not the final architecture.

The current v2 Screen Contract selects `P-002` for Accounts, with a secondary P-001
record Grid, and `P-001` for Hierarchy Levels. Both entities expose separate
required `NameAr` and `NameEn` in create/edit/detail/list/search and valid mock
drafts; locale selection never overwrites the other value.

## 2. Route and module navigation

Keep existing Accounting Finance/Ledger Setup navigation and translation scope. Do
not create a second sidebar/root. Direct account and hierarchy-level routes require
their exact View permission; mutations require the matching resource
Create/Edit/Archive/Restore permission and respect global read-only mode.

## 3. Transport and types

Use explicit AccountTreeNode, AccountDetail, AccountHierarchyLevel, paged Account list,
lookup and ProposedAccountCode transport types. Only feature services call `apiService`;
query keys are child-owned. RowVersion stays opaque. Tenant/company never appear in payloads.

## 4. Validation and forms

Use Zod + React Hook Form + shared `MyForm`/fields. Create mode obtains the D-024
server proposal, initializes Code from it and leaves Code editable. Changing parent or
level never rewrites Code. Server field errors map to controls; 409 reload/refetch is explicit.
Writable Account and Hierarchy Level forms expose `mockDataAction` after authoritative
lookups load; it fills a local draft only, preserves the server proposal and never
fabricates IDs, RowVersion or tenant/company scope. View mode has no mock action.

## 5. Account tree workspace

Reuse `SplitTreeView`/`HierarchicalTreeList`. The closest interaction reference is
`CostCenterTreeDiagram`: controlled selection, search, expand/collapse,
`renderDetailPanel`, `renderEmptyDetailPanel`, contextual add-child/edit and bounded
detail pane. Reuse composition only; do not copy HR fields, permissions, drag rules or domain code.

## 6. Account create/edit/detail

Selecting a lightweight tree node fetches full Account detail/RowVersion before
view/edit/archive. Form fields: parent, hierarchy level, proposed editable code,
bilingual names, AllowPosting, ManualPostingPolicy, CurrencyPolicy and conditional
SpecificCurrencyId. Account dimension constraints are composed later by the Dimensions child.

## 7. Hierarchy Levels screen

`/hierarchy-levels` uses a focused server-backed list/form for LevelNumber, bilingual
names, CanPost, active/archived discovery and archive/restore. It is not rendered
through a generic resource-definition table in the target architecture.

## 8. Lifecycle and feedback

Create/edit/view/archive/restore use shared forms, confirmations and feedback.
Archived Account codes remain reserved and are not offered as reusable codes.
Duplicate create after a proposal race shows the stable conflict, preserves user
input where safe, refetches a fresh proposal for the next attempt and never silently renumbers a submitted code.

## 9. Permissions and read-only mode

Exact `Accounts:*` and `AccountHierarchyLevels:*` action permissions gate their
reads and mutations. Read-only keeps tree,
detail and lists usable while suppressing mutation controls. API denial remains authoritative.

## 10. Query state and truthful criteria

Tree/detail/lookup/list/proposal have separate stable keys. Server list state owns
page/search/status/sort. The UI uses real total metadata only; it must not synthesize
future pages. The typed COA page consumes real server totals; the umbrella generic runtime
remains only for untouched sibling Ledger Setup resources.

Those reachable sibling compatibility forms also expose the shared D-025 mock action.
Their pure generator requires every authoritative lookup, preserves a valid selected
scope lookup, uses distinct real currencies for an exchange-rate pair and never invents
an ID or RowVersion. This is a temporary cross-cutting safety guarantee, not typed-child
completion evidence for packages 1C–1H.

## 11. Localization, RTL, and accessibility

All visible strings are Accounting EN/AR. Split tree/detail, forms, actions and errors
are keyboard-accessible with focus management and translated labels/tooltips. Logical
spacing/direction owns RTL; no native alert/confirm/browser validation.

## 12. Responsive and shared-component contract

Desktop uses bounded master/detail internal panels. Compact widths stack or switch
detail presentation without page-level horizontal overflow. Reuse shared header,
form, select, confirmation, feedback and tree primitives before generic extension.

## 13. Integration and cache behavior

Committed Account/Level changes invalidate relevant list/tree/detail/lookups and
dependent selectors. Currency lookup stays Accounting-owned. Company/session changes
clear company-scoped cache. No realtime correctness dependency.

## 14. Verification and current gaps

Target verification covers D-024 create proposal/edit/duplicate-refetch, tree/detail,
add child, level lifecycle, account archive/restore, permission subsets, read-only,
EN/AR RTL, desktop/compact widths, local mock draft validity and API-backed errors.
Phase 02 typed routes/forms/services/hooks and mock utility tests are implemented and
static/focused verified. Live API-backed Phase 06 evidence remains pending; it is the
only remaining acceptance gate for this child.

## 15. Angular (`web-angular`) implementation baseline — 2026-12-19

The active `web-angular` implementation follows the simplified flexible COA decisions
(`D-035..D-044`, Slice 1 Batch 1) and serves as the primary blueprint for hierarchical
ERP screens alongside `CostCentersPage`:

- **No Hierarchy Levels screen:** Accounts are classified directly by `AccountType` (`1..6`:
  Asset, Liability, Equity, Revenue, Expense, Off-balance) with semantic color accents
  (`accountTypeAccent()`), optional `parentAccountId`, and server-proposed editable codes
  (`parentAccountId` → `1 -> 11 -> 1101`).
- **Onboarding & Excel import:** `[treeToolbarActions]` exposes **Starter template**
  (`EgyptStandard`, `SaudiStandard`, `Blank`) via `CoaOnboardingDialog` and **Import Excel**
  via `CoaImportDialog` (`size="wide"`, local `MyDataGrid` preview).
- **Navigation & layout:** Registered inside `MainShell` sidebar (`accounting-navigation.ts`)
  with no horizontal button-tab bar. `LedgerSetupHubPage` (`/finance/ledger-setup`) composes the
  shared [`WorkspaceHub`](../../../../guides/web/architecture/ANGULAR_WORKSPACE_HUBS.md) with
  grouped operational cards (**Foundation & Governance** and **Dimensions & Currencies**) instead of
  the top-level `/apps` `LauncherGrid`. `AccountsPage` route sets
  `workspaceLayout: 'fill', workspaceDensity: 'compact'`; `PageHeader` uses `variant="collection"
  [compact]="true"` with an inline view badge and view-scoped `[total]` (`FOLLOW-028`).
- **Master-detail tree:** Composes shared `SplitTreeView` (`erp-split-tree-view`) with
  `AccountTreeDetailPanel` (`360px` compact default, strict width containment, pill breadcrumb
  trail, wrapping parent link, dedicated `Sub-accounts` label hidden on posting leaf accounts).
  Full reusable contract and checklist:
  [`ANGULAR_SPLIT_TREE_VIEW.md`](../../../../guides/web/architecture/ANGULAR_SPLIT_TREE_VIEW.md).
- **Cycle-safe editing & dialogs:** `AccountEditor`, `CoaOnboardingDialog`, and
  `CoaImportDialog` follow the [`DialogPanel` containment contract](../../../../guides/web/architecture/ANGULAR_SHARED_COMPONENTS.md#modal-dialog-forms-dialogpanel-contract--2026-12-19)
  (`inline-size: 100%; min-inline-size: 0;`, `[description]`, `[showFooter]="true"` + `dialogActions`,
  no horizontal scroll at `390px`/`1440px`). `AccountsPage` passes `excludedParentIds` computed
  via `buildSplitTree` + `getSplitTreeDescendantIds` so editing a summary account cannot create
  a parent cycle.
- **Server error surfacing & Company Accounting Settings:** `extractServerError()` extracts ProblemDetails `detail` / `message` / `title` before falling back to translated generic copy. `CompanySettingsPage` follows [`ANGULAR_SETTINGS_AND_FORM_PAGES.md`](../../../../guides/web/architecture/ANGULAR_SETTINGS_AND_FORM_PAGES.md) (card `PageHeader`, compact two-column workspace with live summary `<aside>` and compact `PopoverPanel`, 3 `ContentTabs` with `[keepAlive]="true"` and `FormSection` cross-tab focus — **Core ledger**, **GL default accounts**, and **Posting governance** — clearly separated from `Account Determination (Link Accounts)`, Angular Signal Forms + `FormContainer appearance="page" [contentScroll]="false"` sticky footer, searchable `ReferenceField` entity lookups, `UnsavedChanges` guard, and `Reset` baseline action). It loads books from `/api/v1/accounting-books`, handles unconfigured (`404`) settings cleanly, tolerates missing lookup grants (`403`) on secondary dropdowns, and checks `CommandFailure.status === 409` on optimistic-concurrency conflicts.
- **Verification:** Covered by `split-tree-view.utils.spec.ts`, `split-tree-view.spec.ts`,
  `accounts-page.spec.ts`, `company-settings-page.spec.ts`, `cost-centers-page.spec.ts`, `page-header.spec.ts`, and Playwright
  `verify-accounting-slice1-batch1-browser.mjs` (EN/AR, `390`/`1440`, asserting zero outer,
  detail-panel, Edit-dialog, and Onboarding-dialog horizontal overflow, Company Accounting Settings
  sticky-footer visibility and zero outer overflow, and capitalized sidebar labels).

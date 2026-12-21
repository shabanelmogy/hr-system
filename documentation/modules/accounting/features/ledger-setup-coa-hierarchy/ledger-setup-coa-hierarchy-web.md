# Accounting Chart of Accounts and Hierarchy — Next.js Implementation Contract

Status: **Phase 02 typed client implemented and focused/static-verified; live Phase 06 acceptance pending.**

## 1. Feature boundary

Own focused Web workflows for `/finance/ledger-setup/accounts` and
`/finance/ledger-setup/accounts`. The target uses typed COA models/services/
hooks/components; the umbrella `LedgerSetupRecord`/resource renderer is not the final architecture.

The current v2 Screen Contract selects `P-002` for Accounts, with a secondary P-001
record Grid, and no separate hierarchy-level screen. Accounts expose separate
required `NameAr` and `NameEn` in create/edit/detail/list/search and valid mock
drafts; locale selection never overwrites the other value.

## 2. Route and module navigation

Keep existing Accounting Finance/Ledger Setup navigation and translation scope. Do
not create a second sidebar/root. The account route requires
their exact View permission; mutations require the matching resource
Create/Edit/Archive/Restore permission and respect global read-only mode.

## 3. Transport and types

Use explicit AccountTreeNode, AccountDetail and paged Account list,
lookup and ProposedAccountCode transport types. Only feature services call `apiService`;
query keys are child-owned. RowVersion stays opaque. Tenant/company never appear in payloads.

## 4. Validation and forms

Use Zod + React Hook Form + shared `MyForm`/fields. Create mode obtains the D-024
server proposal, initializes Code from it and leaves Code editable. Changing parent
never rewrites Code. Server field errors map to controls; 409 reload/refetch is explicit.
Writable Account forms expose `mockDataAction` after authoritative
lookups load; it fills a local draft only, preserves the server proposal and never
fabricates IDs, RowVersion or tenant/company scope. View mode has no mock action.

## 5. Account tree workspace

Reuse `SplitTreeView`/`HierarchicalTreeList`. The closest interaction reference is
`CostCenterTreeDiagram`: controlled selection, search, expand/collapse,
`renderDetailPanel`, `renderEmptyDetailPanel`, contextual add-child/edit and bounded
detail pane. Reuse composition only; do not copy HR fields, permissions, drag rules or domain code.

## 6. Account create/edit/detail

Selecting a lightweight tree node fetches full Account detail/RowVersion before
view/edit/archive. Form fields: parent, parent/child hierarchy, proposed editable code,
bilingual names, AllowPosting, ManualPostingPolicy, CurrencyPolicy and conditional
SpecificCurrencyId. Account dimension constraints are composed later by the Dimensions child.

## 7. Hierarchy model

The Accounts route uses a focused server-backed tree/list/form for numeric code, bilingual
names, AllowPosting, active/archived discovery and archive/restore. It is not rendered
through a generic resource-definition table in the target architecture.

## 8. Lifecycle and feedback

Create/edit/view/archive/restore use shared forms, confirmations and feedback.
Archived Account codes remain reserved and are not offered as reusable codes.
Duplicate create after a proposal race shows the stable conflict, preserves user
input where safe, refetches a fresh proposal for the next attempt and never silently renumbers a submitted code.

## 9. Permissions and read-only mode

Exact `Accounts:*` action permissions gate their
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

Committed Account changes invalidate relevant list/tree/detail/lookups and
dependent selectors. Currency lookup stays Accounting-owned. Company/session changes
clear company-scoped cache. No realtime correctness dependency.

## 14. Verification and current gaps

Target verification covers D-024 create proposal/edit/duplicate-refetch, tree/detail,
add child, Web import diagnostics, account archive/restore, permission subsets, read-only,
EN/AR RTL, desktop/compact widths, local mock draft validity and API-backed errors.
Phase 02 typed routes/forms/services/hooks and mock utility tests are implemented and
static/focused verified. Live API-backed Phase 06 evidence remains pending; it is the
only remaining acceptance gate for this child.

## 15. Angular (`web-angular`) implementation baseline — 2026-12-19

The active `web-angular` implementation follows the simplified flexible COA decisions
(`D-035..D-044`, Slice 1 Batch 1) and serves as the primary blueprint for hierarchical
ERP screens alongside `CostCentersPage`:

- **No Unified Account hierarchy screen:** The current runtime classifies accounts through the six-value `AccountType` compatibility enum with semantic color accents (`accountTypeAccent()`). The approved target adds a company-scoped dynamic AccountType catalog with fixed `NatureCode` values. That catalog is maintained by Slice 5 of the Accounting Core GL master plan and must not change the operational parent/child tree or posting rules. The Account form and Excel selector remain on the compatibility contract until the COA migration gate is closed. Accounts keep optional `parentAccountId` and server-proposed editable codes (`parentAccountId` → `1 -> 11 -> 1101`).
- **Onboarding & Excel import:** `[treeToolbarActions]` exposes **Starter template**
  (`EgyptStandard`, `SaudiStandard`, `Blank`) via `CoaOnboardingDialog` and **Import Excel**
  via `CoaImportDialog` (`size="wide"`, local `MyDataGrid` preview). The import dialog now
  lets the user choose the Egypt, Saudi, or Blank download preset. The generated workbook
  includes the selected starter rows on `Accounts` and bilingual field/value guidance on
  `Instructions`. The dropdown source values and code mappings are stored in a hidden `_Lists`
  sheet. `AccountType`, `AllowPosting`, `ManualPostingPolicy`, and `CurrencyPolicy` cells use
  clear bilingual labels in Excel data-validation dropdowns, while the importer maps those labels
  back to the numeric API values and the uploaded file remains subject to existing server validation.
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

### Angular Account Determination

For both Link Accounts and Posting Profiles, follow the Fiscal Years and Countries
record footer. Place `ContentTabs` with `fill` and `contentPadding="none"` directly
in `collection-page.shell`. Each tab renders `MyDataGrid` with
`appearance="reference"`, `recordNavigation`, sticky actions and `toolbarFilters`.
Keep a separate `createLocalCollection` per tab. Start at 10 rows and expose
5, 10, 25 and 50 through the shared selector. The table owns row scrolling.
Avoid a second surface card, feature pagination or custom scrolling wrappers.
Test with more than two pages and verify the boundary in both directions.

### Excel import reuse review — 2026-12-21

Before editing, the live 1366×720 dialog repeated the file label and name.
A feature-owned scrolling wrapper obscured the shared footer after loading the
three-row workbook. The reviewed owners below are relative to web-angular/src/app.

| Structure | Shared owner | Reviewed consumer |
| --- | --- | --- |
| Modal, heading, close and action slot | shared/ui/dialogs/dialog-panel/dialog-panel.html | modules/accounting/ledger-setup/components/coa-onboarding-dialog/coa-onboarding-dialog.html |
| File commands, requirements, metrics and preview | shared/ui/imports/spreadsheet-import-panel/spreadsheet-import-panel.html | modules/reference-data/geographical-information/countries/components/country-import-view/country-import-view.html |
| File action projection | SpreadsheetImportPanel.actionsTemplate | modules/reference-data/geographical-information/countries/pages/countries-read-page/countries-read-page.html |
| Preview and record navigation | shared/ui/collections/my-data-grid/my-data-grid.html and CollectionFooter | modules/accounting/ledger-setup/pages/account-determination-page/account-determination-page.html |
| Empty, error and row feedback | shared/ui/feedback/feedback-state/feedback-state.html and StatusBadge | modules/reference-data/geographical-information/countries/components/country-import-view/country-import-view.html |

Accounts uses the wide DialogPanel action slot because import opens over the
account hierarchy or list. The reference assumes XLSX with 100 rows. The existing
account parser accepts XLSX, XLS and CSV. ImportAccountsCommandValidator allows
1,000 rows per batch. The panel must describe the actual policy. PrimeNG MCP
FileUpload, Dialog and Table metadata were consulted for the shared controls.

The panel projects one live actionsTemplate into dialogActions alongside Cancel.
The header retains the shared close and focus behavior. No separate feature file
input, toolbar, status card, scrolling wrapper or paginator is needed. Use the
shared filePolicy, acceptedTypes and submitLabel inputs when the import contract
differs from the default. The original Countries defaults stay in the shared owner.

Preview rows use worksheet row numbers as stable IDs. Blank lines leave gaps in
the numbering. Missing codes or names and repeated normalized codes are shown
in Validation details and block the whole batch. Pending means awaiting server
validation. The server still owns existing-code, currency and hierarchy checks.
If the API rejects a submitted batch, its row diagnostics are keyed back to the
original worksheet row and shown in that row's Validation details while the
dialog and complete preview remain open. The top-level alert and notification
still summarize the rejected request. The preview has no row selection or row
mutations. Sorting and paging do not alter the complete account array sent to
the API. Replacing or clearing the file removes old feedback. Closing or
completing an import discards the draft.

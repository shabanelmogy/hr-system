# Angular Master-Detail TreeView (`SplitTreeView`) — design contract

Reviewed: 2026-12-19. Scope: Angular 22.2.3 / PrimeNG 22.1.4.

This document defines the canonical **Master-Detail TreeView** component (`erp-split-tree-view`)
in `web-angular`, mirroring the `web-next` `SplitTreeView` / `HierarchicalTreeList` reference
pattern (including the Cost Centers and Chart of Accounts master-detail screens).

## 1. Mandatory reuse rule

Every hierarchical master-data screen in `web-angular` (such as **Chart of Accounts**,
**Cost Centers**, **Departments**, **Divisions**, or hierarchical categories) **must** compose
the shared `SplitTreeView` from `src/app/shared/ui/public-api.ts`.

Do **not** build a feature-local `<ul>` tree list, custom split pane, duplicated search bar,
or parallel expand/collapse toolbar. Feature pages own only:

- API calls and domain state (via their owning service and scoped reads)
- Permissions and action handlers (`addChild`, `move`, `edit`, `archive`, `restore`)
- Typed item accessors (`SplitTreeItemAccessors<T>`)
- Domain-specific node badges (`[erpSplitTreeNodeBadges]`)
- Domain-specific detail inspector (`[erpSplitTreeDetail]`) and overview (`[erpSplitTreeEmptyDetail]`)

### Choosing the right workspace component

| Data shape / workflow | Required shared component |
| --- | --- |
| Self-referencing hierarchy (`parentId`) with node detail inspection | **`SplitTreeView`** (`erp-split-tree-view`) |
| Flat parent directory browsing related child records | `SelectionWorkspace` (`erp-selection-workspace`) |
| Flat tabular or card collection | `MyDataGrid` / `CardList` |

## 2. Visual anatomy and layout

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ PageHeader (title, Back, view toggles [Tree | Grid | Cards], Add, Refresh)   │
└──────────────────────────────────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────────────────────────────┐
│ Toolbar: [ Search... ]   [treeToolbarActions]  [N items] [↕] [⊟] | [◧]       │
├──────────────────────────────────────────┬───────────────────────────────────┤
│ Master Tree Pane (erp-scroll-viewport)   │ Detail Inspector Pane (360px)     │
│ ┌──────────────────────────────────────┐ │ (erp-scroll-viewport)             │
│ │ 📁 Company Root / Top Level          │ │ [Icon] Name [Active]     [×]      │
│ └──────────────────────────────────────┘ │        CODE · Secondary Name      │
│ ▾ 📁 [1]   Assets       [Parent] [2]     │ ───────────────────────────────── │
│   │ ▾ 📁 [11] Current   [Parent] [1]     │ [Edit] [Add Sub] [Move] [Archive] │
│   │   │ • 👛 [1101] Cash   [Sub]         │                                   │
│   │       (selected: 4px start border    │ HIERARCHY TRAIL                   │
│   │        + soft primary background)    │ [Root] › [1 Assets] › [11 Cash]   │
│                                          │                                   │
│                                          │ HIERARCHY & RELATIONSHIPS         │
│                                          │ Depth Level:  [Level 2]           │
│                                          │ Parent:       1 Assets            │
│                                          │                                   │
│                                          │ SUB-ITEMS [1]                     │
│                                          │ ┌───────────────────────────────┐ │
│                                          │ │ Cash                      [›] │ │
│                                          │ │ 1101                          │ │
│                                          │ └───────────────────────────────┘ │
└──────────────────────────────────────────┴───────────────────────────────────┘
```

### Region contracts

1. **Unified Toolbar**
   - Logical start: compact shared `erp-text-field` (`labelVisibility="sr-only"`, `inputMode="search"`, search icon).
   - `[treeToolbarActions]` slot: feature-supplied compact controls (for example, `Starter template` / `Import Excel` on Chart of Accounts, or `Record Status` filter on Cost Centers).
   - Trailing shared controls: total item count pill (`treeView.itemCount`), **Expand All** (`unfoldMore`), **Collapse All** (`unfoldLess`), subtle vertical divider, and **Detail Panel Toggle** (`sidebar`, rendered only when `[erpSplitTreeDetail]` is projected).
2. **Master Tree Pane**
   - Bounded inside `erp-scroll-viewport` (`fillContent=true`).
   - Top dashed **Root Anchor** banner (`data-tree-root="true"`): clicking clears selection to return to the overview / empty detail panel.
   - Indentation: `26px` per depth level using logical `padding-inline-start`.
   - Vertical ancestor connector lines aligned to each parent's expand toggle using logical `inset-inline-start`.
   - Node icons: `folderOpen` / `folder` (`--warning`) for summary/parent nodes, `wallet` (`--primary`) for leaf/posting nodes (overridable via `getIsLeafStyle`).
   - Monospace code pill (`dir="ltr"`), primary name (truncated with full `title`), muted secondary name (hidden below `520px` container width).
   - Trailing badges: custom `[erpSplitTreeNodeBadges]` slot or default `Parent` / `Sub` badge, plus child count pill (`--warning` outline) when a node has children, and `Archived` pill (`--destructive` outline) when `isDeleted` is true.
   - Quick actions (`addChild`, `move`, `edit`): visible on hover, focus-within, selection, narrow containers (`<= 520px`), and coarse pointers; always stop event propagation.
   - Visual states:
     - **Selected:** `4px` logical-start `--primary` border, soft `--primary` background tint, accented code pill and bold title.
     - **Search match:** `--warning` border and soft warning tint; ancestors auto-expand without mutating the user's manual expansion set.
     - **Archived:** reduced opacity with danger `Archived` badge.
3. **Detail Inspector Pane**
   - Bounded inside its own `erp-scroll-viewport` (`fillContent=true`) so master and detail scroll independently while the outer page remains fixed.
   - Default desktop width: `360px` compact default (configurable via `[detailPanelWidth]`).
   - Standard section order (modeled on the `CostCenterTreeDiagram` reference):
     1. Header: `36×36` primary-tinted icon tile, title + status badge, monospace code + secondary name, close button.
     2. Permission-scoped action toolbar (`Edit`, `Add Sub-Item`, `Move`, `Archive` / `Restore`).
     3. **Hierarchy Trail**: clickable root chip + ancestor chips + active current chip with RTL-aware chevrons.
     4. **Hierarchy & Relationships** card: depth level badge, clickable wrapping parent link, and domain attributes.
     5. **Sub-Items** section: count pill + clickable child cards to navigate directly inside the tree (hidden on leaf/posting nodes that cannot have children).
     6. **Description & Metadata** section (or domain-specific metadata).
   - **Width containment rule:** every detail-panel component must set `:host { display: block; inline-size: 100%; min-inline-size: 0; }` and `.detail-panel { inline-size: 100%; max-inline-size: 100%; min-inline-size: 0; box-sizing: border-box; }`. Use compact pill breadcrumb chips (`max-inline-size: 100%; text-overflow: ellipsis;`) and wrapping inline parent links (`overflow-wrap: anywhere;`) instead of `nowrap` buttons so long Arabic/English names never widen the panel or clip right-aligned badges or the close button.
   - **Dialogs launched from tree/detail actions** (Add, Edit, Move, Import, Onboarding) must follow the [DialogPanel form containment contract](ANGULAR_SHARED_COMPONENTS.md#modal-dialog-forms-dialogpanel-contract--2026-12-19) (`inline-size: 100%; min-inline-size: 0;`, no hardcoded `min-width`, `[description]`, `[showFooter]="true"` + `dialogActions`, and `size="wide"` for preview grids) so no horizontal scrollbar appears at desktop or mobile widths.
   - **Empty / Overview state** (`[erpSplitTreeEmptyDetail]`): centered icon tile, title, brief instruction, and concise summary counts (for example, active/root counts).

## 3. Responsive, RTL, theme and accessibility contract

- **Container-driven split (`container: split-tree / inline-size`):**
  - `>= 760px` container width: two-column grid `minmax(0, 1fr) minmax(280px, var(--split-tree-detail-width, 360px))` separated by `border-inline-start`.
  - `<= 759px` container width: stacked bounded regions `minmax(220px, 1fr) minmax(200px, 42%)` separated by `border-block-start`.
  - `<= 520px` container width: full-width search bar, hidden secondary names and default type badge, always-visible quick actions.
- **No outer page scroll & full viewport height:** route definitions for Master-Detail TreeView screens must set `data: { workspaceLayout: 'fill', workspaceDensity: 'compact' }` (reduces TopBar/bottom inset to `8px`/`12px`). Feature page SCSS must include `@use '.../shared/ui/layout/collection-page'; @include collection-page.shell;` (ensuring `:host` and `main` stretch to 100% height with `gap: 0`), and `PageHeader` uses `[compact]="true"` on `variant="collection"` (`min-height: 0`, `padding: 6px 12px`, `margin-block-end: 10px`, placing the active view badge inline beside the title) to maximize vertical space for the tree workspace. Inside the flex `.workspace`, `.split-tree-shell` uses `block-size: 100%; min-block-size: 0;` to fill the remaining viewport without bottom dead space or short-window overflow.
- **RTL safety:** all spacing, borders, guides, and chevrons use logical CSS properties (`padding-inline-start`, `border-inline-start`, `inset-inline-start`) and RTL-aware chevron rotation. Monospace codes stay `dir="ltr"`.
- **Theming:** exclusively consumes semantic CSS tokens (`--surface`, `--background`, `--border`, `--primary`, `--foreground`, `--muted-foreground`, `--warning`, `--success`, `--destructive`, `--ring`) — supports Light, Dark, and all 5 token palettes automatically.
- **Keyboard & ARIA:**
  - `role="tree"` with `role="treeitem"`, `aria-selected`, `aria-expanded`, `aria-level`.
  - `ArrowDown` / `ArrowUp`: move focus between visible rows.
  - `ArrowRight` / `ArrowLeft`: RTL-aware expand / focus first child, and collapse / focus parent.
  - `Enter` / `Space`: select focused node or root anchor.
  - Touch (`@media (pointer: coarse)`): row actions expand to `44px` targets and rows keep at least `48px` height.
- **Localization:** reuses existing `core.json` keys under `treeView.*` (`itemCount`, `expandAll`, `collapseAll`, `showDetails`, `hideDetails`, `companyTopLevelNoParent`, `parent`, `sub`, `archived`, `addSubItem`, `moveItem`, `edit`, `selectItemPrompt`).

## 4. Public API reference

Exported from `web-angular/src/app/shared/ui/public-api.ts` (owner: `src/app/shared/ui/tree-view/`):

| Export | Purpose |
| --- | --- |
| `SplitTreeView` (`erp-split-tree-view`) | Generic master-detail hierarchical tree component |
| `SplitTreeDetailTemplate` (`ng-template[erpSplitTreeDetail]`) | Typed template for the selected node detail panel; bind `[erpSplitTreeDetail]="items"` for strict type inference (`$implicit`, `node`, `parent`, `trail`, `children`, `depth`, `close`, `selectNode`) |
| `SplitTreeEmptyDetailTemplate` (`ng-template[erpSplitTreeEmptyDetail]`) | Optional overview template shown when no node is selected |
| `SplitTreeNodeBadgesTemplate` (`ng-template[erpSplitTreeNodeBadges]`) | Optional template to replace the default `Parent` / `Sub` row badge; bind `[erpSplitTreeNodeBadges]="items"` for strict type inference |
| `buildSplitTree` | Pure cycle-safe hierarchy builder (normalizes `null`/`undefined`/`0`/`''` parents; attaches orphans to roots) |
| `findMatchingAndAncestorIds` | Case-insensitive search matcher with ancestor reveal |
| `flattenSplitTree` | Visibility-aware tree flattener computing guide-line depths |
| `getSplitTreeTrail` | Returns the root-to-node ancestor chain for breadcrumb rendering |
| `getSplitTreeDescendantIds` | Returns all descendant IDs — **use this to prevent cycles in Move / Reparent dialogs** |

## 5. Reviewed reference consumers

| Screen | Location | Pattern demonstrated |
| --- | --- | --- |
| **Chart of Accounts** | `web-angular/src/app/modules/accounting/ledger-setup/pages/accounts-page/` | `Tree` + `Grid` views, `[treeToolbarActions]` (`Starter template`, `Import Excel`), custom `[erpSplitTreeNodeBadges]` (Account Type + Posting/Summary), remote `accountById` detail hydration with stale-request guard |
| **Cost Centers** | `web-angular/src/app/modules/accounting/ledger-setup/pages/cost-centers-page/` | `Tree` (default) + `Grid` + `Cards` views, `[treeToolbarActions]` (`Record Status` filter), `Add Sub-Center` pre-selecting parent, cycle-safe `CostCenterMoveDialog` using `getSplitTreeDescendantIds`, full `CostCenterTreeDetailPanel` mirroring `web-next` |

## 6. Verification & UI review acceptance

Apply [UI review acceptance](UI_REVIEW_ACCEPTANCE.md) before closing a tree screen change:

- Desktop side-by-side split (`1440px`) and compact stacked layout (`390px`), navigation open & closed.
- EN (`ltr`) and AR (`rtl`), including mirrored chevrons, logical border accents, and `dir="ltr"` codes.
- Light and Dark themes.
- Expand all / Collapse all / individual toggle / search with ancestor reveal and warning match highlight / Clear selection via Root banner.
- Detail inspector toggle, breadcrumb navigation, child card navigation, permission-scoped actions, and cycle-safe Move dialog (if enabled).
- Keyboard navigation (`ArrowUp`/`ArrowDown`/`ArrowLeft`/`ArrowRight`/`Enter`/`Space`).
- Independent scrolling in master and detail viewports with zero outer document overflow.

## 7. End-to-End Screen Adoption Checklist (Chart of Accounts & Cost Centers Blueprint)

Apply every item below when building or migrating any similar hierarchical screen (for example:
**Departments**, **Divisions**, **Categories**, **Warehouses**, **Dimensions**, **Locations**):

1. **Navigation:** Register links inside the `MainShell` sidebar group (`SHELL_ADDITIONAL_NAVIGATION`, see `accounting-navigation.ts`). Do **not** add a horizontal button-tab bar beneath `PageHeader`.
2. **Full-height & compact workspace:** Set `data: { workspaceLayout: 'fill', workspaceDensity: 'compact' }` on the route (`ApplicationFrame` inset `72px 12px 12px`). In the feature page SCSS, use `@use '.../shared/ui/layout/collection-page'; @include collection-page.shell;` and `.workspace { display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; min-width: 0; }`. Inside `SplitTreeView`, `.split-tree-shell` uses `block-size: 100%; min-block-size: 0;`.
3. **Compact `PageHeader`:** Use `variant="collection" [compact]="true"` so the active view badge (`Hierarchy` / `Cost Centers Tree`) sits inline beside the title (`min-height: 0`, `padding: 6px 12px`, `margin-block-end: 10px`). Set `[filterable]="view() !== 'tree'"` and keep `[total]` accurately scoped to the active view (`FOLLOW-028`), e.g. `view() === 'tree' ? flatItems().length : (source().result?.total ?? 0)`.
4. **Shared `SplitTreeView` & Toolbar:** Project screen-specific actions/filters into `[treeToolbarActions]` using compact action tokens (`--action-min-height: 30px; --action-padding-x: 10px; --action-padding-y: 3px; --action-radius: 8px; --action-font-size: 0.78rem;`, expanding to `44px` on `@media (pointer: coarse)`). Supply semantic color-coded badges via `[erpSplitTreeNodeBadges]` (e.g., `accountTypeAccent()`). Under `520px` container width, `.node-trailing` automatically wraps below `.node-main` so names never truncate to zero width.
5. **Compact `360px` Detail Panel:** Inherit the shared `360px` default (`detailPanelWidth`). Set `:host { display: block; inline-size: 100%; min-inline-size: 0; }` and `.detail-panel { inline-size: 100%; max-inline-size: 100%; min-inline-size: 0; box-sizing: border-box; }`. Use a `36×36` icon tile, compact pill breadcrumb chips (`max-inline-size: 100%; text-overflow: ellipsis;`), wrapping inline parent links (`overflow-wrap: anywhere;`), a dedicated **Sub-Items** label (`Sub-accounts` / `Sub-Cost Centers`), hide the empty sub-items section on leaf/posting nodes, and keep `44px` touch targets on coarse pointers.
6. **Modal Dialogs (`DialogPanel`):** Never set `min-width` in `rem`/`vw`/`px` on projected dialog content. Use `inline-size: 100%; min-inline-size: 0;`, pair grids `repeat(2, minmax(0, 1fr))` with `> * { min-inline-size: 0; }` collapsing to `minmax(0, 1fr)` below `600px`, `[description]` for subtitles, `[showFooter]="true"` with `<ng-container dialogActions>` for sticky footers, and `size="wide"` for preview grids. Prevent parent cycles using `buildSplitTree` + `getSplitTreeDescendantIds` (passed to `excludedParentIds` in edit dialogs and Move dialogs). Extract API ProblemDetails messages (`detail` → `message` → `title`) before falling back to generic translated error text.
7. **Browser & Visual Verification Gates:** Run Playwright checks in EN and AR at both `390px` and `1440px` asserting:
   - zero outer document overflow (`document.documentElement.scrollWidth <= window.innerWidth + 1`),
   - zero detail-panel clipping (`panel.scrollWidth <= panel.clientWidth + 1`),
   - zero horizontal scroll inside every opened modal (`[role="dialog"]` and `.p-dialog-content`),
   - populated lookup values (including the selected parent option) and readable non-truncated names on mobile.

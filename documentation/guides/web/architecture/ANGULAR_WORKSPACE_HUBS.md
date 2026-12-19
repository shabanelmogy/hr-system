# Angular Workspace Hubs Contract (`WorkspaceHub`)

Applies to all module sub-layouts (`/apps/:moduleCode`) and submodule hub pages (such as
`/finance/ledger-setup`) in `web-angular`.

## 1. Boundary: `LauncherGrid` vs `WorkspaceHub`

| Component | Allowed Surface | Visual Anatomy |
| --- | --- | --- |
| `LauncherGrid` (`erp-launcher-grid`) | **Exclusively** the top-level `/apps` Modules Browser (`variant="module"`) | Centered hero heading + square icon-first app tiles (`206px` / `188px`) |
| `WorkspaceHub` (`erp-workspace-hub`) | All module sub-layouts (`/apps/:moduleCode`) and submodule workspace hubs (`/finance/ledger-setup`, future hubs) | Compact `PageHeader appearance="card"` + grouped sections + horizontal operational cards (`40px` icon tile, Title Case heading, description, optional badge, RTL arrow) |

Do NOT reuse `LauncherGrid` inside a module or submodule hub.

## 2. Route & Shell Contract

- Every route rendering `WorkspaceHub` sets:
  ```ts
  data: { workspaceLayout: 'fill', workspaceDensity: 'compact' }
  ```
- Outer page scrolling is forbidden; `WorkspaceHub` scrolls only inside its internal
  `<erp-scroll-viewport>`.
- Host component stylesheets use `:host { display: flex; flex: 1; min-block-size: 0; min-inline-size: 0; overflow: hidden; }`.

## 3. Public API (`shared/ui/public-api.ts`)

- `WorkspaceHub` (`erp-workspace-hub`):
  - Inputs: `title`, `subtitle`, `icon`, `badge`, `backLabel`, `sections`, `items`, `emptyTitle`.
  - Outputs: `backRequested`.
  - Slots: `[hubHeaderActions]` (header extras) and `[hubSummary]` (optional overview/KPI band above sections).
- `WorkspaceHubItem`: `{ id, label, description?, href, icon, accent, badge?, eyebrow? }`.
- `WorkspaceHubSection`: `{ id, title, description?, items }`.
- Empty sections are filtered out automatically so permission-gated hubs never render blank groups.

## 4. Reference Consumers

- `web-angular/src/app/platform/modules/pages/module-browser/` — keeps `LauncherGrid` for `/apps` and composes `WorkspaceHub` for `/apps/:moduleCode`.
- `web-angular/src/app/modules/accounting/ledger-setup/pages/ledger-setup-hub-page/` — canonical grouped `WorkspaceHub` with **Foundation & Governance** and **Dimensions & Currencies** sections.

## 5. Verification Checklist

1. `/apps` retains `LauncherGrid` (`.launcher-tile`) unchanged.
2. `/apps/:moduleCode` and submodule hubs render `erp-workspace-hub .hub-card` with zero `.launcher-tile`.
3. Every heading inherits the global Title Case policy (`text-transform: capitalize`).
4. RTL arrows mirror cleanly (`[dir='rtl']`).
5. Zero outer horizontal/vertical overflow at `1440px` and zero horizontal overflow at `390px` in EN/AR.
6. Playwright screenshots inspected for `en/1440`, `ar/1440`, and `en/390`.

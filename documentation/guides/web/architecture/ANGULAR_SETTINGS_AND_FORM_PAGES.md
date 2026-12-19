# Angular Settings & Routed Form Pages Contract

Applies to all routed settings, configuration, and full-page form screens in `web-angular`.
This document codifies the canonical layout, shared-component composition, Signal Forms lifecycle,
and verification rules extracted from the reviewed `TenantEditorWorkspace` and
`CompanyGeographySettings` implementations and applied to `CompanySettingsPage`.

## 1. Route & Shell Contract

- Every routed settings or full-page configuration screen MUST declare:
  ```ts
  {
    path: '...',
    canActivate: [featureGuard],
    canDeactivate: [unsavedNavigationGuard],
    data: { workspaceLayout: 'fill', workspaceDensity: 'compact' },
    loadComponent: () => import('...').then((m) => m.FeatureSettingsPage),
  }
  ```
- Outer page scrolling is **forbidden** on desktop and compact viewports: the route fills the
  `ApplicationFrame` content region, and only the inner `ScrollViewport` inside `FormContainer`
  (and the summary `<aside>`) scrolls.
- Dirty/pending drafts MUST be registered with `UnsavedChanges` (`shared/data/public-api`) so
  `unsavedNavigationGuard` protects users from accidental navigation loss.

## 2. Page Header Contract

- Always render `PageHeader` with `appearance="card"` (NEVER default `plain` on a routed settings
  page):
  - `[title]`, `[subtitle]`, `[backLabel]="'actions.back' | uiText"`, `[backDisabled]="saving()"`,
    `(backRequested)="back()"`.
  - Project concise status and utility actions directly into the header slots:
    - Live configuration state `StatusBadge` (`pill="true"`, semantic `accent`: `var(--success)` /
      `var(--warning)`).
    - Compact-screen summary `PopoverPanel` (`.compact-summary`, hidden above `64rem`, visible at
      `<= 64rem` when the right-hand `<aside>` collapses).
    - Icon-only refresh `ActionButton` (`appearance="icon"` + `<erp-icon buttonIcon name="refresh" />`).

## 3. Responsive Two-Column Workspace Anatomy

- Outer host and workspace grid:
  ```scss
  :host {
    display: flex;
    flex: 1;
    min-block-size: 0;
    min-inline-size: 0;
    overflow: hidden;
  }

  .settings-workspace {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    gap: 0.75rem;
    flex: 1;
    inline-size: 100%;
    block-size: 100%;
    min-block-size: 0;
    min-inline-size: 0;
  }

  .editor-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(17rem, 21rem);
    gap: 0.75rem;
    block-size: 100%;
    min-block-size: 0;
  }

  @media (max-width: 64rem) {
    .editor-layout {
      grid-template-columns: minmax(0, 1fr);
    }
    aside {
      display: none;
    }
    .compact-summary {
      display: block;
    }
  }
  ```
- **Forbidden anti-patterns:**
  - Do NOT constrain the main form to a left-aligned `max-width` column that wastes horizontal
    space on laptop/desktop monitors.
  - Do NOT stack nested bordered `SurfaceCard`s inside another `SurfaceCard` (causes heavy double
    borders and wasted padding).

## 4. Main Form Surface (`SurfaceCard` + `FormContainer` + Signal Forms)

- Wrap the form in one compact filled `SurfaceCard`:
  ```html
  <erp-surface-card
    class="editor-card"
    [title]="title()"
    [headerVisible]="false"
    [fill]="true"
    [compact]="true"
  >
    <erp-form
      appearance="page"
      [fillContent]="true"
      [hideHeader]="true"
      [form]="form"
      [title]="title()"
      [submitLabel]="'actions.save' | uiText"
      [showSubmit]="canEdit()"
      [pending]="saving()"
      [readOnly]="!canEdit() || saving()"
      [feedback]="saveError()"
    >
      ...
    </erp-form>
  </erp-surface-card>
  ```
- `FormContainer` owns the inner `ScrollViewport` AND the persistent sticky footer. The primary
  Save button MUST remain visible inside the initial `1440x900` viewport without scrolling:
  - `formTools`: show an `unsavedChanges` `StatusBadge` when `form().dirty()`.
  - `formActions`: show an outlined Reset `ActionButton` (disabled when `!form().dirty() || saving()`).
  - `formSubmitIcon`: project `<erp-icon formSubmitIcon name="save" />` into the primary submit button.
- Use **Angular Signal Forms** (`form(...)`, `REQUIRED`, `validate`,
  `submission: { action: () => this.save(), ignoreValidators: 'none' }`).
  - Keep the primary Save button enabled even when required fields are incomplete so submission
    reveals field-level errors, populates `ValidationSummary`, and focuses the first invalid field.
  - Do NOT bind reserved `[value]`, `[required]`, or `[disabled]` inputs onto native `[formField]`
    hosts (see [`ANGULAR_SIGNAL_FORMS.md`](ANGULAR_SIGNAL_FORMS.md)).
- **Field control selection:**
  - Use searchable, clearable `ReferenceField` (`<erp-reference-field>`) for business entity lookups
    (currencies, books, accounts, branches, cost centers, etc.). Pass `[clearable]="false"` only for
    required entity selections.
  - Reserve `OptionSelect` strictly for small personal preferences, enum selectors, or toolbar
    filters — NOT for searchable business entity lists.
  - Render policy/governance toggles with `BooleanField` (`kind="switch"`) inside a subtle bordered
    callout row (`.governance-card`) alongside a live `StatusBadge` and short explanatory hint.
- **Section layout & tabbed grouping:**
  - Whenever a routed settings page contains 2 or more distinct configuration groups, organize them
    with `ContentTabs` (`[keepAlive]="true"`, `[fill]="true"`, `contentPadding="compact"`) inside
    `<erp-form [contentScroll]="false" (sectionFocusRequested)="chooseTab($event)">`, marking each
    group with `formSection="<tab-id>"` and giving each tab panel its own `<erp-scroll-viewport>`.
    This keeps the tab bar pinned, eliminates inner scrolling on short desktop windows, preserves
    cross-tab validation auto-focus, and keeps inactive drafts mounted.
  - Give each section a compact `.section-head` with a `32px` tinted `<erp-icon>` tile, `h3` title,
    and concise 1-line description. All page, card, section, dialog, and tab headings inherit the
    shared global Title Case (`text-transform: capitalize`) policy from `src/styles.scss`.
  - Arrange inputs in a balanced 2-column grid (`.field-pair`:
    `repeat(2, minmax(0, 1fr))` collapsing to `1fr` at `@media (max-width: 40rem)`).

## 5. Live Summary Sidebar (`<aside>`)

- Place a compact, filled `SurfaceCard` inside `<aside>` with `<erp-scroll-viewport>` wrapping a
  reusable `<ng-template #summaryBody>` shared with the header's `.compact-summary` `PopoverPanel`:
  - Live status pill badges (e.g., Configured / Unconfigured, Standard / Strict policy).
  - Compact `MetricCard` items (`[compact]="true"`) summarizing key active selections (counts,
    selected codes/names, last updated timestamp).
  - Short guidance note explaining the impact of saving.
- For tabbed settings workspaces (such as `SettingsPage` managing multiple independent domains),
  keep `ContentTabs` (`[fill]="true"`) directly under the `PageHeader`, and apply this same
  `FormContainer` + `ReferenceField` + sticky-footer discipline inside each tab's form.

## 6. Reference Consumers

- `web-angular/src/app/platform/tenants/management/components/tenant-editor-workspace/` — canonical
  two-column routed editor + live `<aside>` draft summary + compact `PopoverPanel`.
- `web-angular/src/app/platform/settings/components/company-geography-settings/` — Signal Forms +
  `FormContainer` + `ReferenceField` + `UnsavedChanges` integration.
- `web-angular/src/app/platform/settings/pages/settings-page/` — multi-domain tabbed settings host.
- `web-angular/src/app/modules/accounting/ledger-setup/pages/company-settings-page/` — canonical
  two-column routed accounting settings workspace.

## 7. Verification Checklist

Before closing any routed settings or full-page form screen:

1. Route sets `workspaceLayout: 'fill'`, `workspaceDensity: 'compact'`, and `unsavedNavigationGuard`.
2. `PageHeader` uses `appearance="card"` with back button, status badge, refresh button, and compact
   summary `PopoverPanel`.
3. Business entity lookups use searchable `ReferenceField` (not `OptionSelect`).
4. Primary Save button sits in `FormContainer`'s persistent sticky footer and is visible inside the
   initial `1440px` desktop viewport without scrolling.
5. `Reset` button restores the last loaded/saved baseline; `UnsavedChanges` warns before losing edits.
6. Zero outer page horizontal/vertical overflow at `1440px` desktop and zero horizontal overflow at
   `390px` compact width in both EN (LTR) and AR (RTL).
7. Unit specs cover configured load, unconfigured (`404`) initial state, secondary lookup `403`
   tolerance (where applicable), and required-field validation blocking submission.
8. When tabbed with `ContentTabs`, verify `[keepAlive]="true"`, `[contentScroll]="false"` on
   `FormContainer`, and automatic cross-tab focus when submitting with invalid hidden required fields.
9. Playwright screenshots reviewed visually for `en/1440`, `ar/1440`, and `en/390`.

# Web (Next.js) documentation

Angular migration uses shared UI adapters over PrimeNG for every workflow widget.
Reuse or extend those adapters before adding a control. Plain browser select,
radio/checkbox/date/number widgets and unenhanced buttons are rejected by the
Angular architecture check, including external templates. Content/sidebar scrolling
uses shared `erp-scroll-viewport` over PrimeNG ScrollArea; context help uses
PrimeNG Tooltip. Context labels are complete on desktop and icon-only when the
viewport or available toolbar is at most1199px. See the current
[implementation evidence](../../modules/platform/features/angular-module-context-navigation/IMPLEMENTATION_REPORT.md).

## Architecture

| Document | Use it for |
| --- | --- |
| [architecture/ANGULAR_COLLECTION_VIEWS.md](architecture/ANGULAR_COLLECTION_VIEWS.md) | Current Grid/Cards/Chart/Report/Import/Tree design contract, intentional differences and open findings |
| [architecture/ANGULAR_SPLIT_TREE_VIEW.md](architecture/ANGULAR_SPLIT_TREE_VIEW.md) | Mandatory Master-Detail TreeView (`SplitTreeView`) contract, anatomy, API and reference consumers |
| [architecture/ANGULAR_SETTINGS_AND_FORM_PAGES.md](architecture/ANGULAR_SETTINGS_AND_FORM_PAGES.md) | Mandatory routed settings & full-page form workspace contract (two-column layout, Signal Forms, sticky footer, live summary) |
| [architecture/ANGULAR_WORKSPACE_HUBS.md](architecture/ANGULAR_WORKSPACE_HUBS.md) | Mandatory `WorkspaceHub` contract distinguishing operational module/submodule hubs from the top-level `/apps` `LauncherGrid` |
| [ANGULAR_ENVIRONMENT.md](ANGULAR_ENVIRONMENT.md) | Angular `.env` API selection: local or hosted test API |
| [architecture/ANGULAR_CODE_STYLE.md](architecture/ANGULAR_CODE_STYLE.md) | Mandatory Angular Clean Code, external HTML/SCSS, formatting and checks |
| [ANGULAR_AGENT_SKILLS.md](ANGULAR_AGENT_SKILLS.md) | Official Angular developer skill: usage, ERP integration, pinned source and updates |
| [architecture/frontend-architecture-reference.md](architecture/frontend-architecture-reference.md) | Layering, ownership, shared components |
| [architecture/frontend-architecture-manifest.md](architecture/frontend-architecture-manifest.md) | Generated module/route ownership inventory |
| [architecture/business-feature-template.md](architecture/business-feature-template.md) | Shape of a new business feature |
| [architecture/module-generator.md](architecture/module-generator.md) | Frontend module generator |
| [architecture/performance-baseline.md](architecture/performance-baseline.md) | Performance budget and baseline |
| [ERP_FRONTEND_MASTER_PLAN.md](ERP_FRONTEND_MASTER_PLAN.md) | Frontend foundation plan (`frontend-foundation-hardening`) |
| [WEB_API_READINESS_REVIEW.md](WEB_API_READINESS_REVIEW.md) | Web/API contract readiness |
| [server-managed-feature-reference.md](server-managed-feature-reference.md) | Server-managed feature pattern |

## Feature books

Feature-specific books live with their module: `../../modules/<module>/features/<feature>/` (see [modules](../../modules/README.md)).


## Angular implementation references

- [Shared components](architecture/ANGULAR_SHARED_COMPONENTS.md).
- [Master-Detail TreeView (`SplitTreeView`)](architecture/ANGULAR_SPLIT_TREE_VIEW.md).
- [Settings & Routed Form Pages](architecture/ANGULAR_SETTINGS_AND_FORM_PAGES.md).
- [Workspace Hubs (`WorkspaceHub`)](architecture/ANGULAR_WORKSPACE_HUBS.md).
- [Signal Forms and lightweight form utilities](architecture/ANGULAR_SIGNAL_FORMS.md).
- [Component composition and extraction rules](architecture/ANGULAR_COMPONENT_COMPOSITION.md).
- [Current component decomposition and verification — 2026-11-05](architecture/ANGULAR_COMPONENT_DECOMPOSITION_2026-11-05.md).

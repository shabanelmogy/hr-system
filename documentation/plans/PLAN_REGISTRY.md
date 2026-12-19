# Planning Registry

This is the central index for ERP business/build plans.

## Rules

- Every plan gets one stable kebab-case Plan ID.
- Registry points to the canonical plan; it does not duplicate it.
- Update status whenever a quality gate changes.
- Never mark `Implementation Ready` until G0–G4 pass.
- Deferred plans require a reopening trigger.
- Closed plans remain indexed.

## Active plans

| Plan ID | Capability | Module | Status | Canonical plan | Target | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `web-angular-migration` | Independent Angular 22 + PrimeNG Web client | Platform | Draft | [`documentation/plans/business/web-angular-migration/PLAN.md`](business/web-angular-migration/PLAN.md) | Current Web functional parity | web-next retired 2026-11-12 (D44), read-only reference; no BFF. Super Admin clients S4-A1…A5, S4-A4b/c, S4-A4a/S4-A7 and S4-A6 final review Closed (D52, local/automated web-only scope; 207/1,087 tests, 17/17 browser scripts). Countries on production route (D44). Hosted gates PROD-028/030/031/032, FOLLOW-032, PROD-019, RISK-020 open. |
| `frontend-foundation-hardening` | Frontend foundation / hardening | Cross-cutting Web | In Progress | [`documentation/guides/web/ERP_FRONTEND_MASTER_PLAN.md`](../guides/web/ERP_FRONTEND_MASTER_PLAN.md) | Current | Existing canonical plan; moved under `documentation/guides/web/` on 2026-10-12. |
| `enterprise-saas-core` | Enterprise SaaS production core | Cross-platform Platform | In Progress | [`documentation/plans/product/ENTERPRISE_SAAS_CORE_ROADMAP.md`](product/ENTERPRISE_SAAS_CORE_ROADMAP.md) | Enterprise Pilot | P0 contains completed and still-open items; canonical roadmap remains in place. |
| `workforce-planning` | Workforce Planning to Hire | HR + Accounting integration | In Progress | [`documentation/modules/hr/features/workforce-planning/workforce-planning-request.md`](../modules/hr/features/workforce-planning/workforce-planning-request.md) | V1 | Phases 0–6 source/migrations and automated checks are recorded; deployment/browser/mobile evidence remains separately tracked. |
| `mobile-erp-readiness` | Mobile ERP foundation and release readiness | Cross-cutting Mobile | In Progress | [`documentation/guides/mobile/MOBILE_ERP_READINESS_AND_PHASED_PLAN.md`](../guides/mobile/MOBILE_ERP_READINESS_AND_PHASED_PLAN.md) | Preview/Store readiness | Repository foundation is advanced; external artifact/device release gates are centralized under `notes/`. |

## Planned / Draft

| Plan ID | Capability | Module | Status | Canonical plan | Target | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `platform-error-logs` | Error logs and scoped diagnostics | Platform | Closed | [`documentation/plans/business/platform-error-logs/PLAN.md`](business/platform-error-logs/PLAN.md) | Error log viewer V1 | Closed for authorized development/automated scope 2026-10-17; live migration and API/Web/Mobile checks verified, written education delivered. Native PROD-026, capture RISK-010 and inherited full/release gates remain explicit. |
| `platform-user-permissions-and-company-localization` | Direct user grants and company UI localization | Platform | Closed | [`documentation/plans/business/platform-user-permissions-and-company-localization/PLAN.md`](business/platform-user-permissions-and-company-localization/PLAN.md) | ERP platform administration V1 | S1 and S2 closed for authorized automatic scope 2026-10-17; native PROD-026 and full-gate FOLLOW-006/FOLLOW-007 remain open. |
| `omnichannel-erp-product` | Omnichannel ERP / digital channels product blueprint | Cross-platform | Draft | [`documentation/plans/product/OMNICHANNEL_ERP_PRODUCT_BLUEPRINT.md`](product/OMNICHANNEL_ERP_PRODUCT_BLUEPRINT.md) | Long-term | Product/ownership/sequencing blueprint; does not create runtime modules or routes. |
| `van-sales` | Van Sales / field sales | Sales + Inventory + Accounting + Mobile | Draft | [`documentation/plans/product/VAN_SALES_PRODUCT_PLAN.md`](product/VAN_SALES_PRODUCT_PLAN.md) | Future MVP | Future product/implementation plan; prerequisite business modules must be stabilized first. |
| `accounting-delivery` | Accounting module delivery | Accounting | Draft | [`documentation/modules/accounting/DELIVERY-ROADMAP.md`](../modules/accounting/DELIVERY-ROADMAP.md) | Module roadmap | Canonical module roadmap; individual capabilities use separate gated business plans. |
| `accounting-core-gl` | Accounting Core General Ledger | Accounting | Draft | [`documentation/plans/business/accounting-core-gl/PLAN.md`](business/accounting-core-gl/PLAN.md) | Accounting Core V1 | Grill-Me completed 2026-12-19 (`D-035..D-044`): `DEC-029..031` resolved (no `AccountHierarchyLevels`, numeric hierarchical code proposal, EG/SA/blank/Excel templates); unified `Dimensions` (`Branch`+`CostCenter`+percentage split), `AccountingCompanySettings`, `Account Determination` (2 tabs), visible `Books`, starter journals, `Spot` default FX, Option B hybrid `Void` + `Reverse`/`Auto-Reverse`, per-period Month Close, `API → web-angular → mobile-react`. External ETA/ZATCA (`DEC-007/032/033/034`) deferred for Core GL screens (`D-035`). Formal G0–G4 re-scoring precedes Slice 1 runtime work. |
| `point-of-sale-delivery` | Point of Sale module delivery | PointOfSale | Draft | [`documentation/modules/point-of-sale/DELIVERY-ROADMAP.md`](../modules/point-of-sale/DELIVERY-ROADMAP.md) | Module roadmap | Foundation exists; first domain slice still requires full planning gates. |
| `inventory-delivery` | Inventory module delivery | Inventory | Draft | [`documentation/modules/inventory/DELIVERY-ROADMAP.md`](../modules/inventory/DELIVERY-ROADMAP.md) | Module roadmap | Foundation exists; first domain slice still requires full planning gates. |
| `contacts-delivery` | Contacts module delivery | Contacts | Draft | [`documentation/modules/contacts/DELIVERY-ROADMAP.md`](../modules/contacts/DELIVERY-ROADMAP.md) | Module roadmap | First Party slice exists; future slices must be planned independently. |
| `crm-delivery` | CRM module delivery | CRM | Draft | [`documentation/modules/customer-relationship-management/DELIVERY-ROADMAP.md`](../modules/customer-relationship-management/DELIVERY-ROADMAP.md) | Module roadmap | Appointments exists; broader CRM roadmap requires reconciliation and gated feature plans. |
| `reference-data-delivery` | Reference Data module delivery | ReferenceData | Draft | [`documentation/modules/reference-data/DELIVERY-ROADMAP.md`](../modules/reference-data/DELIVERY-ROADMAP.md) | Module roadmap | Several geographic/reference slices exist; future capabilities require their own gated plans. |
| `reporting-delivery` | Reporting module delivery | Reporting | Draft | [`documentation/modules/reporting/DELIVERY-ROADMAP.md`](../modules/reporting/DELIVERY-ROADMAP.md) | Module roadmap | Crystal Reports exists; future reporting capabilities require gated plans. |
| `managed-crystal-reporting-reliability` | Managed Crystal Reporting Reliability | Reporting | Draft | [`documentation/plans/business/managed-crystal-reporting-reliability/PLAN.md`](business/managed-crystal-reporting-reliability/PLAN.md) | Development readiness and production-safe release | Business correctness first: canonical entity contracts, `fiscalyears`, entity-aware validation and cross-client acceptance; runtime operations follow and security is the final implementation phase. No child is Active until explicitly authorized. |
| `hr-delivery` | HR module delivery | HR | Draft | [`documentation/modules/hr/DELIVERY-ROADMAP.md`](../modules/hr/DELIVERY-ROADMAP.md) | Module roadmap | Feature-specific canonical books remain authoritative over the high-level roadmap. |
| `platform-delivery` | Platform technical capability delivery | Platform | Draft | [`documentation/modules/platform/DELIVERY-ROADMAP.md`](../modules/platform/DELIVERY-ROADMAP.md) | Module roadmap | Additional ownership moves require concrete evidence, not cosmetic restructuring. |
| `platform-branch-ownership` | Branch master in Platform and branch-restricted access (Branch Manager) | Platform + HR | Closed | [`documentation/plans/business/platform-branch-ownership/PLAN.md`](business/platform-branch-ownership/PLAN.md) | S1 and S2 Closed | ADR-009. S1 moved Branch master to Platform; S2 implemented `UserBranchAccess`, `ICurrentBranchScope`, `Branch Admin` template, and Web/Mobile editors (`web-next` excluded per `D-011`); closed `DEF-018`; no data migration (pre-production). |
| `crystal-report-ai-view-designer` | AI report view/designer | Reporting | Draft | [`documentation/modules/reporting/features/crystal-report-manager/AI_REPORT_VIEW_DESIGNER_PLAN.md`](../modules/reporting/features/crystal-report-manager/AI_REPORT_VIEW_DESIGNER_PLAN.md) | Future reporting slice | Must pass G0–G4 before runtime implementation begins. |
| `erp-platform-template` | Reusable business/SaaS platform template and School merge | Cross-platform Platform | Draft | [`documentation/plans/business/erp-platform-template/PLAN.md`](business/erp-platform-template/PLAN.md) | Platform Template V1 | Review report `REVIEW.md`; slices S0–S8 (hygiene, licences, planning kit, shared tokens, patterns, record scope, workspace generator, collaboration). Open DEC-011 … DEC-015. |
| `education-module` | School operations as the Education module | Education (new) | Draft | [`documentation/plans/business/education-module/PLAN.md`](business/education-module/PLAN.md) | Education V1 | Seeded from the School Management analysis; blocked at G2 by `erp-platform-template` S7 record scope; DEC-016 open. |

| `super-admin-administration` | Super Admin administration and authorized UI texts | Platform | Closed | [`documentation/plans/business/super-admin-administration/PLAN.md`](business/super-admin-administration/PLAN.md) | S1 Global administration access; S2 Authorized global UI texts | User-authorized global entries and permission-filtered en/ar overrides; company scope unchanged. |

| `company-email-templates` | Company account email templates | Platform | Closed | [`documentation/plans/business/company-email-templates/PLAN.md`](business/company-email-templates/PLAN.md) | S1 Company account email templates | Company-only; Web edit/native preview; safe anonymous fallback. |

## Deferred

| Plan ID | Capability | Module | Owner | Reopen trigger | Canonical plan |
| --- | --- | --- | --- | --- | --- |

## Closed

| Plan ID | Capability | Module | Closed date | Canonical plan | Verification |
| --- | --- | --- | --- | --- | --- |

## Existing plans

Do not move established canonical plans just to make this registry tidy. Register the current canonical path first. Move only as a separate documentation restructuring task that updates all links/manifests/generation gates.

Existing plans imported into this registry default to `Draft` unless their current
canonical evidence clearly supports a stronger status under this planning system.
Being detailed or historically implemented is not by itself evidence that G0–G4
have been reconciled.

## Cross-plan note registries

Production-only checks, deferred improvements, known risks, follow-ups, and open
decisions are not duplicated across plans. They live under
`documentation/plans/notes/` and are referenced by stable IDs.

| `platform-message-logs` | Company message logs | Platform | Implementation Ready | [`documentation/plans/business/platform-message-logs/PLAN.md`](business/platform-message-logs/PLAN.md) | Message Logs V1 | Company-only Email/detail/Excel; independent retention child follows. |

| `global-crystal-template-management` | Angular versioned global Crystal template administration | Reporting | GCT-1 execution-ready; integrated acceptance Active | [`documentation/plans/business/global-crystal-template-management/PLAN.md`](business/global-crystal-template-management/PLAN.md) | GCT-1 | Additive global schema/API/shared Angular manager implemented and technically verified; FOLLOW-024 owns hosted/native/browser acceptance. |

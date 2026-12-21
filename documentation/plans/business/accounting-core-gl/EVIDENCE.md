# Accounting Core GL — Evidence Ledger

> **Review reopened — 2026-11-04.** Earlier delivery/acceptance conclusions below
> are historical evidence. The requester sets zero accepted implementation for
> the restarted review and Angular as the target Web client. Current fiscal
> source observations are recorded separately below; none proves live behavior.

## Scope of investigation

Inspected the Accounting module bootstrap, DbContext and DI, current Fiscal Years
API/tests/Web/Mobile surfaces, Accounting architecture/roadmap, the detailed Arabic
Accounting source plan, shared client UI libraries, and the canonical planning system.

## Evidence ledger

| Evidence ID | Classification | Finding | Source | Planning consequence |
| --- | --- | --- | --- | --- |
| E-001 | VERIFIED CURRENT | Accounting already has Contracts, Domain, Application, Infrastructure, Presentation, bootstrap and module tests. | `api/Modules/Accounting/*`; `AccountingModule.cs:12-33` | Extend current module; no parallel stack. |
| E-002 | VERIFIED CURRENT | `AccountingDbContext` owns `acc`, migrations, RowVersion and tenant isolation. | `AccountingDbContext.cs:14-88`; `DependencyInjection.cs:26-45` | New Core GL entities use existing context/schema/history. |
| E-003 | VERIFIED CURRENT | Accounting owns Inbox/Outbox and `PartyReference`. | `AccountingDbContext.cs:44-50`; `DependencyInjection.cs:38-45` | Reuse messaging/projection boundaries. |
| E-004 | VERIFIED CURRENT | Module catalog exposes the `invoicing` and `ledger-setup` submodules (Fiscal Years permissions are part of ledger-setup); Contacts is an optional dependency. | `AccountingModule.cs:15-26` | Extend existing module definition. |
| E-005 | VERIFIED CURRENT | Fiscal Years have API/CQRS, permissions, concurrency and lifecycle operations. | `FiscalYearsController.cs:10-110`; `FiscalYearsControllerContractTests.cs` | Fiscal Years are dependency/reference, not greenfield work. |
| E-006 | VERIFIED CURRENT | Web has a routed Accounting Fiscal Years feature using shared list/form/permission patterns. | `web-next/src/modules/accounting/fiscal-years/` | Use as Web implementation reference. |
| E-007 | VERIFIED CURRENT | Mobile has Fiscal Years using `AppListScreen`, `AppDataTable`, shared permissions/forms/dialogs. | `mobile-react/src/modules/accounting/fiscal-years/` | Use as Mobile implementation reference. |
| E-008 | VERIFIED CURRENT | Web shared UI includes grid, page header, form system, feedback/dialogs and hierarchy components. | `web-next/src/shared/components/` | Reuse-first COA/list/form mapping. |
| E-009 | VERIFIED CURRENT | Mobile shared UI includes `AppForm`, `AppDataTable`, `AppListScreen`, `AppStateView`, `AppHierarchicalTree`. | `mobile-react/src/shared/components/` | Reuse-first Mobile mapping. |
| E-010 | VERIFIED CURRENT | Platform owns identity/tenancy/company; HR owns Branch/CostCenter; Accounting owns financial truth. | `documentation/modules/accounting/ARCHITECTURE.md:8-30` | No duplicate master data. |
| E-011 | VERIFIED CURRENT | Roadmap records Fiscal Years implemented and orders configuration → COA → GL → subledgers → integrations → close/reporting. | `documentation/modules/accounting/DELIVERY-ROADMAP.md:7-44` | Align the first new plan to current state. |
| E-012 | REQUESTED TARGET | Core GL is the first major business milestone proving setup → journal → posting → GL/TB → reverse/correct → period control. | `documentation/modules/accounting/SOURCE-PLAN_AR.md:123-144`; requester approval | Scope this plan to the backbone. |
| E-013 | REQUESTED TARGET | Posting is centralized, balanced, immutable, idempotent, concurrency-safe and server-authoritative. | `documentation/modules/accounting/SOURCE-PLAN_AR.md:51-71` | Plan invariants and acceptance rules. |
| E-014 | REQUESTED TARGET | Posting Profiles are effective-dated/versioned; missing/ambiguous match blocks posting. | `documentation/modules/accounting/SOURCE-PLAN_AR.md:68,86` | No hard-coded source accounts. |
| E-015 | REQUESTED TARGET | Web and Mobile are required; offline financial posting excluded. | `documentation/modules/accounting/SOURCE-PLAN_AR.md:18,62,71` | Plan client parity and online mutation authority. |
| E-016 | REQUESTED TARGET | External UI is design input; project shared components remain canonical. | `PLAN_CREATION_PROTOCOL.md:93-125`; `AGENTS.md:79-121` | UI reuse mapping required. |
| E-017 | ASSUMPTION | Manual journal + GL/TB is enough to prove the posting backbone before AP/AR. | Dependency analysis | Validate at Core GL acceptance. |
| E-018 | VERIFIED CURRENT | Current Fiscal Years lifecycle drives/generated period states as part of the year lifecycle, but current evidence does not expose an independent per-period close/lock API. | `FiscalYearsController.cs`; `FiscalYear.cs`; `FiscalPeriod.cs` | Slice 1 reuses current authority only; Month Closing/per-period control is explicit additive target scope later. |
| E-019 | UNKNOWN | Launch jurisdiction/statutory/retention baseline not fixed. | No approved policy | DEC-007. |
| E-020 | REQUESTED TARGET | Core GL V1 uses one functional currency and one primary book per company; multi-currency postings keep historical/applied-rate evidence; reporting currency is optional report-time translation; additional adjustment books are deferred. | Requester-approved discovery, DEC-008 | Freeze Slice 1 book/currency schema without a parallel reporting ledger. |
| E-021 | REQUESTED TARGET | Branch is analysis/authorization context only in Core GL V1; branch balancing/intercompany are deferred. | Requester-approved discovery, DEC-009 | Do not build interbranch/intercompany balancing into Slice 1. |
| E-022 | REQUESTED TARGET | Approval and SoD are policy-driven: None/Single/MultiLevel, default blocked self-approval, separate Approve/Post permissions, audited override/reopen. | Requester-approved discovery, DEC-010 | Workflow can implement configurable policies without hard-coded thresholds. |
| E-025 | REQUESTED TARGET | Company COA ownership, configurable hierarchy/posting levels, control-account manual-posting policy and configurable dimensions are approved. | Requester-approved discovery | Slice 1 setup contracts can be frozen. |
| E-026 | REQUESTED TARGET | Link Accounts is direct typed purpose mapping; banks map by BankAccount, contacts by ContactGroup + PartyRole + Purpose, with specific overrides; complex conditions use Posting Profiles. | Requester-approved discovery | One underlying account-determination model, two UX levels. |
| E-027 | REQUESTED TARGET | Source modules send typed purpose/components and accounting context without GL AccountIds; Accounting resolves accounts and owns journals/GL. | Requester-approved discovery | Freeze future posting boundary and prevent module coupling. |
| E-028 | REQUESTED TARGET | `JournalEntry` + `JournalLine` is the only financial truth; posting makes the same lines immutable; report acceleration uses rebuildable projections only. | Requester-approved discovery | Remove duplicated PostedLedgerEntry persistence target. |
| E-029 | HISTORICAL PHASE-00 DISCOVERY | Phase 00 inspection found a company-scoped `Currency` master inside HR Organizational Structure with `CurrencyCode`, symbol, `ExchangeRateToDefault` and `IsDefault`; HR financial workflows persisted currency **codes**, not `CurrencyId` foreign keys. Earlier Geography/Countries guidance already reserved financial Currency ownership for Finance/Payroll once that bounded context existed. | Phase 00 repository evidence; `organizational-structure-review.md:9-41`; `GEOGRAPHICAL_INFORMATION_DOMAIN_GUIDE.md:152-156`; `countries-review.md:151-154`; HR currency-code scan | Repository is development-only, so do not preserve the transitional owner. Rebaseline to one Accounting Currency master from `InitialAccounting`; `InitialHr` never creates Currency. HR consumes `IAccountingCurrencyCatalog` for snapshot validation. |
| E-030 | VERIFIED CURRENT | Current runtime has no BankAccount, PaymentMethod or Cashbox/Safe master, and Contacts currently exposes Party identity/events but no ContactGroup/PartyRole model. | Repository scan of `api/Modules`; `Contacts.Domain/Party.cs`; `Contacts.Contracts/PartyIntegrationEvents.cs` | Link Accounts keeps the approved typed/effective-dated model, but a source-specific mapping type is selectable only when its owning master/Contract exists. Slice 1 must not create fake source masters or placeholder FKs. Company-purpose defaults remain usable for the first posting context. |
| E-031 | SUPERSEDED (BRANCH & COSTCENTER) | Branch ownership moved from HR (`hr.Branches`) to Platform (`platform.Branches` + `IBranchDirectory` + `Branches:*`) in `platform-branch-ownership` S1 (`ADR-009`). CostCenter ownership moved from HR (`hr.CostCenters`) to Accounting (`acc.CostCenters` + `IAccountingCostCenterCatalog` + `CostCenters:*` + `/api/v1/cost-centers`). Currency stays owned by Accounting (`acc.Currencies`). | `Platform.Domain/Companies/Entities/Branch.cs`; `Platform.Contracts/Branches/`; `Accounting.Domain/Finance/LedgerSetup/Entities/CostCenter.cs`; `Accounting.Contracts/CostCenterCatalogContracts.cs`; `HR.Domain/OrganizationalStructure`; D-020; `ADR-009` | Consume `IBranchDirectory` / `/api/v1/branches/lookup` for branches, `IAccountingCostCenterCatalog` / `/api/v1/cost-centers/lookup` for cost centers, and `IAccountingCurrencyCatalog` for currencies. |
| E-032 | VERIFIED CURRENT | Currency client ownership is cut over end-to-end: Web and Mobile route management through `/finance/ledger-setup/currencies`, the former HR Organizational Structure Currency route/screen is removed, and HR user-selected CurrencyCode controls consume the Accounting active lookup. Read/page/lookup access uses `Currencies:View`; mutations use the exact `Currencies:Create/Edit/Archive/Restore` claim. | `web-next/src/modules/accounting/currencies/`; `web-next/src/lib/auth/route-access.ts`; `mobile-react/src/modules/accounting/currencies/`; `mobile-react/src/platform/auth/presentation/rbac/route-manifest.ts`; `documentation/guides/mobile/MOBILE_API_COMPATIBILITY_MATRIX.json` | Keep one client ownership path and do not require a Currency mutation permission merely to populate HR Currency selectors. |
| E-033 | VERIFIED CURRENT | Phase 01 Ledger Setup Domain/API implements configurable hierarchy/accounts/dimensions, one primary Book, Journal definitions, FX, mappings/profiles and deterministic resolve preview through CQRS ports and thin controllers. | `api/Modules/Accounting/**/Finance/LedgerSetup`; `LedgerSetupDomainTests.cs` | Client slices may consume one canonical server contract; JournalEntry/posting remains absent. |
| E-034 | VERIFIED CURRENT | Mutable setup masters have explicit archive/restore, archived discovery, dependency guards, shared atomic resources and localized stable errors; effective/versioned records have an explicit non-destructive alternative. Global localization composition moved from HR to the host, and future module scaffolds receive an executable review gate. | `LedgerSetupLifecycleCommands.cs`; `LedgerSetupLifecycleTests.cs`; `HostJsonStringLocalizer.cs`; `LocalizationOwnershipArchitectureTests.cs`; `New-ErpModule.ps1` | A green build alone cannot close a feature; entity completion and localization ownership are mandatory for future modules. |
| E-035 | VERIFIED CURRENT | Named Slice 1 domain masters use distinct Arabic/English values in the current domain or typed feature contracts: Fiscal Year, Currency, Account, Dimension Definition/Value, Book, Journal Definition, Exchange Rate Type and Posting Profile expose `NameAr`/`NameEn`. | `api/Modules/Accounting/ErpSystem.Modules.Accounting.Domain/Finance/FiscalYears/Entities/FiscalYear.cs`; `api/Modules/Accounting/ErpSystem.Modules.Accounting.Domain/Finance/LedgerSetup/Entities/`; Fiscal Years/Currency/COA typed client sources | Preserve bilingual values through create/edit/view/list/search and both clients; translation catalogs alone are not acceptance evidence. |
| E-036 | VERIFIED CURRENT / TARGET SPLIT | Fiscal Years and Currency have typed Web/Mobile feature ownership; COA has typed Web/Mobile source through Phase 03 but pending live verification. Remaining Ledger Setup client routes are reachable through generic catch-all resource models and therefore are compatibility evidence, not accepted target child architecture. | `web-next/src/modules/accounting/fiscal-years/`; `web-next/src/modules/accounting/currencies/`; `web-next/src/modules/accounting/ledger-setup/coa-hierarchy/`; Mobile counterparts; generic Ledger Setup resource screens | Revalidate Fiscal Years/Currency in roadmap order; complete COA live evidence; refactor remaining children into typed owners before claiming client completion. |
| E-037 | REQUESTED ACCEPTANCE AUTHORITY | The user requires a complete manual scenario after every Accounting roadmap step and will explicitly authorize or reject the transition to the next step. | User instruction; `MANUAL_ACCEPTANCE_SCENARIO_TEMPLATE.md`; `manual-acceptance/FISCAL-YEARS-STEP-01.md` | Keep one step Active; send exact Web/actual-device, bilingual, permission, negative, UI-pattern, cleanup and evidence cases; never infer acceptance from automation or silence. |
| E-023 | NOT APPLICABLE | Consumer pricing/refunds/subscriptions/AI/UGC licensing are not Core GL scope. | Core GL scope | Commercial terms N/A for this slice. |
| E-024 | NOT APPLICABLE | Payment-provider link/webhook lifecycle is not Accounting Core GL ownership. | `ARCHITECTURE.md:78-93` | Future Payments owner handles provider state. |

## Document approval review

| Evidence ID | Classification | Finding | Source | Planning consequence |
| --- | --- | --- | --- | --- |
| E-045 | VERIFIED CURRENT | Journal definitions accept and persist a mode (`None`, `Single`, `MultiLevel`). The API source search found no shared document policy with ordered User or Role assignments. | Accounting LedgerSetup `LedgerSetupEnums.cs`, `JournalDefinition.cs`, `LedgerSetupContracts.cs`, `LedgerSetupConfigurations.cs` | A mode cannot identify the people authorized to approve. Recheck shared contracts before Slice 2. |
| E-046 | VERIFIED CURRENT | Platform resolves assignable roles by tenant. This alone does not establish approval eligibility. | `api/Modules/Platform/ErpSystem.Modules.Platform.Infrastructure/Features/Security/Authorization/Services/TenantRoleAssignmentService.cs` | Use Platform identity and scope contracts for eligibility. |
| E-047 | REQUESTED TARGET | Select a document type and assign multiple users or roles independently to each ordered approval level in Application. | Requester clarification, D-052 | JournalEntry consumes the shared policy in Slice 2. |
| E-048 | REQUESTED TARGET | The requester approved Platform ownership of shared document approval. The consuming module retains authority over its documents. | D-053 and [DEC-035](../../notes/DECISION_BACKLOG.md) | Verify the Platform contract and Accounting integration in Slice 2. |
| E-049 | REQUESTED TARGET | The requester selected configurable rules per level. `AnyOne` remains an option alongside `All` and `MinimumCount`. | Latest requester decision, D-052 | Verify mixed rules, distinct voters, invalid thresholds and concurrent decisions in Slice 2. |
| E-050 | VERIFIED CURRENT | Angular and Mobile group Users and Roles under Administration. Neither inspected launcher exposes a document approval policy entry. | `web-angular/src/app/platform/modules/presentation/administration-module.ts`, `web-angular/src/app/composition/authenticated-routes/authenticated-routes.ts`, `mobile-react/src/platform/modules/registry/administration-launcher.ts` | Reuse the company Administration entry pattern on both clients. |
| E-051 | REQUESTED TARGET | The requester approved company Administration for the shared policy editor. | D-053 | Plan configuration alongside Users and Roles, with individual review actions on Journal Entry. |

## Conflicts / drift found

| ID | Sources in conflict | Authoritative now | Required correction |
| --- | --- | --- | --- |
| DRIFT-001 | Root plan treats business/Fiscal Years as not started vs current runtime/roadmap | Runtime + current roadmap | Treat Fiscal Years as VERIFIED CURRENT. |
| DRIFT-002 | Root plan calls itself execution plan vs central planning system/module roadmap | `documentation/plans/` + current roadmap | Root becomes source/roadmap material; feature plan is execution authority. |
| DRIFT-003 | Old phases package says all phases unstarted/canonical | Runtime + central planning protocol | Reclassify package as historical/source reference. |
| DRIFT-004 | Root plan includes payment-provider concerns in Accounting | Current Accounting architecture | Keep provider lifecycle out of Core GL. |
| DRIFT-005 | RESOLVED (`ADR-009` + COSTCENTER CUTOVER): Accounting architecture attributed Branch to Platform while legacy runtime placed Branch and CostCenter in HR | `ADR-009` (`platform.Branches`) for Branch; Accounting runtime (`acc.CostCenters`, `IAccountingCostCenterCatalog`, `CostCenters:*`) for CostCenter | Both `Branch` (`platform.Branches`) and `CostCenter` (`acc.CostCenters`) have been moved out of HR into their canonical owners (Platform and Accounting); `web-next` cutover remains excluded/deferred under `D-011`. |
| DRIFT-006 | Phase 00 found a transitional HR Currency master even though canonical Geography/Countries guidance reserved financial Currency ownership for Finance/Payroll | D-020 clean-development rebaseline + canonical Geography/Countries guidance | Rewrite the development baselines: Accounting owns `acc.Currencies` from `InitialAccounting`; `InitialHr` never creates `hr.Currencies`; remove cutover/data-preservation artifacts and any legacy default/rate authority. |

## Gaps that code/evidence cannot answer

| Gap | Why it matters | Owner | Decision / assumption / note ID |
| --- | --- | --- | --- |
| Initial jurisdiction/retention | Changes statutory fields/evidence/retention | Product + Accounting + Compliance | DEC-007 |
| Book/reporting-currency model | Resolved for V1; reopen only for parallel-ledger/stored-reporting requirements | Product + Architecture | DEC-008 |
| Branch/intercompany behavior | Deferred outside V1 | Product + Architecture | DEC-009 |
| SoD/override matrix | Baseline resolved; stricter company/jurisdiction policy may reopen | Product + Security + Finance | DEC-010 |
| Representative scale | Needed for production acceptance | Accounting + Performance | RISK-007 |

## External/version-sensitive evidence

No external product documentation proves current runtime behavior. Historical
Odoo/Dynamics/NetSuite links remain capability-comparison material only.
Jurisdiction-specific requirements must be researched after DEC-007.

## Historical audit conclusion — retained for traceability

Current foundations, Fiscal Years, Currency ownership and the broad Slice 1
Domain/API are proven. Currency has historical typed client/closure evidence but is
queued for current v2 revalidation. COA has typed Web/Mobile implementation evidence
through Phase 03 and still needs live/database/closure evidence. The other Ledger
Setup client routes remain generic compatibility surfaces that must become typed
children; their reachability is not completion. Later posting/ledger slices remain
target work. Named domain entities already establish `NameAr`/`NameEn` as the data
shape, and the v2 child contracts now make end-to-end bilingual create/edit/view/list
verification an explicit closure gate. DEC-008/009/010 are requester-resolved;
DEC-007 was then treated as a jurisdiction-dependent production-launch decision;
the reopened review corrects it to a country-dependent design and release
dependency. See current discovery and the fiscal research companion.

## Fiscal-localization source review — 2026-11-04

These are current read-only **source observations**, not accepted runtime delivery.
Graphify provided initial navigation; direct source established the facts below.
No live database or authority account was inspected.

| Evidence ID | Classification | Finding | Source | Planning consequence |
| --- | --- | --- | --- | --- |
| E-038 | VERIFIED CURRENT | Platform Company already contains LegalName, RegistrationNumber, TaxNumber, RegistrationCountryId, DefaultCurrencyCode and TimeZoneId. | `api/Modules/Platform/ErpSystem.Modules.Platform.Domain/Companies/Entities/Company.cs` | Reuse owner facts/contracts; none establishes complete fiscal readiness. |
| E-039 | VERIFIED CURRENT | HR Branch is an organizational entity with its own code/lifecycle/timezone; the inspected entity has no ETA/ZATCA registration/device fields. | `api/Modules/HR/ErpSystem.Modules.HR.Domain/OrganizationalStructure/Entities/Branch.cs` | Design legal fiscal-site mappings under DEC-034 without changing branch ownership by assumption. |
| E-040 | VERIFIED CURRENT | Contacts Party exposes scoped identity, display name, email/phone and revision, not complete buyer fiscal identity in this entity. | `api/Modules/Contacts/ErpSystem.Modules.Contacts.Domain/Party.cs` | Verify/extend owning contracts and freeze document snapshots; manual GL's optional Party dependency does not settle invoicing. |
| E-041 | VERIFIED CURRENT | AccountingCompanySettings source holds functional currency and primary book; ExchangeRates.cs holds dated/versioned FX source. | `api/Modules/Accounting/ErpSystem.Modules.Accounting.Domain/Finance/LedgerSetup/Entities/AccountingCompanySettings.cs`; `ExchangeRates.cs` in the same directory | Fiscal profiles/regime/channel readiness and fiscal FX applicability remain design work. |
| E-042 | VERIFIED CURRENT | InvoiceQrCodeService.cs uses GenerateZatcaQrCode with five TLV fields. | `api/Modules/Accounting/ErpSystem.Modules.Accounting.Infrastructure/Features/Finance/Invoicing/Services/InvoiceQrCodeService.cs` | Saudi-oriented helper; no proof of Egyptian eReceipt QR, signed invoices or ZATCA Phase 2. |
| E-043 | VERIFIED CURRENT | Inspected Inventory Domain/Contracts contain catalog category/subcategory work; PointOfSale Domain contains AssemblyReference only. | `api/Modules/Inventory/ErpSystem.Modules.Inventory.Domain/`; `api/Modules/Inventory/ErpSystem.Modules.Inventory.Contracts/`; `api/Modules/PointOfSale/ErpSystem.Modules.PointOfSale.Domain/` | Product/service/UOM and sales/device contracts cannot be presumed implemented from module names; DEC-034 owns the boundary. |
| E-044 | REQUESTED CHANGE | Requester requires multiple activities, B2B/B2C and electronic invoices/receipts; initial design now covers Egypt/Saudi while Egypt remains first explicitly selected launch. | `DISCOVERY.md` section 15; D-030–D-033 | Broaden the operational-release specification while preserving a bounded GL foundation and the planning hold. |

Official external sources, their versions/limitations and unapproved design
recommendations are recorded in
[`FISCAL_LOCALIZATION_REVIEW.md`](FISCAL_LOCALIZATION_REVIEW.md), not presented
as existing ERPSYSTEM capabilities. DEC-007/032/033/034 remain open.


## Integrated classification evidence

The approved classification outcome is now part of the Core GL master plan. The
current AccountType API slice adds a company-scoped `AccountTypeDefinition` catalog
with fixed `NatureCode` values and preserves the operational Account compatibility
field. Financial statement templates, mappings, Builder UI and statement rendering
remain queued under Slice 5.

The preparatory Angular catalog screen now exists under
`web-angular/src/app/modules/accounting/ledger-setup/pages/account-types-page/` with
shared collection controls, bilingual NatureCode labels, route guards and a focused
client test. Type-check, lint, architecture, catalog and production-build checks pass.
This source preparation does not advance the active roadmap step.

The implementation contract is [`decomposition/account-type-catalog.md`](decomposition/account-type-catalog.md).

# Crystal Report Manager Review Artifacts

Use this file as the evidence ledger for one feature. Replace every bracketed value. Mark a row `N/A` only with a written reason.

The reusable contract for integrating future business features is
[`documentation/modules/reporting/CRYSTAL_REPORT_MANAGER_INTEGRATION_GUIDE.md`](../../CRYSTAL_REPORT_MANAGER_INTEGRATION_GUIDE.md).
This artifact remains the implementation evidence and verification history.

## Metadata

### Print palettes and demo variants — 2026-12-20 preflight

Extend the existing P-001 manager detail workflow for global and tenant reports.
Reporting owns policy, existing Publish authority and row-version checks. Angular
uses ThemeService and the existing shared OptionSelect, FormContainer, ActionButton
and FeedbackState in both overview dialogs. Reviewed consumers are the Countries
GlobalReportCriteria, the manager's revision form and the existing appearance
preferences selector. Keep the two service and state owners, ReportCriteria,
PageHeader and PdfViewer. No parallel selector or preview. PrimeNG MCP unavailable.
No new permission, data source or screen. Existing clients may omit the palette.

Scope includes fiscalyears and addresstypes for the demo tenant, and countries,
states, districts and system-error-logs for the existing global manager. Inventory
found two published definitions. Preserve logical identities and grants. Each
layout is independently selectable. Only retire superseded demo versions after
checking their published replacements. Record runtime, UI and hosted results
independently. API and Angular are required. Existing Next.js and Mobile clients
retain the optional request contract, with management UI excluded for this change.

### Shared report UI review — 2026-12-20

The supplied Fiscal Years capture shows a clipped selector, unpadded fields,
short action buttons and a generic render error. The P-001 report view uses
the following implementation references, reviewed before editing. Paths are
relative to `web-angular/src/app/`.

| Structure | Existing owner and reference |
| --- | --- |
| Header, views and filters | `shared/ui/layout/page-header/page-header.html` in `modules/reference-data/geographical-information/countries/pages/countries-read-page/countries-read-page.html`. Keep the host header and its single filter toggle. |
| Criteria, selector, search and reset | `modules/reporting/global-reports/components/global-report-criteria/global-report-criteria.html` uses `shared/ui/forms/form-container/form-container.html` in sidebar mode, `shared/ui/forms/fields/reference-field/reference-field.html`, TextField, AppIcon and ActionButton. Share the form and selector across catalog types. |
| Preview and feedback | `modules/reporting/global-reports/components/global-report-view/global-report-view.html` uses `shared/ui/layout/report-workspace/report-workspace.html`, ScrollViewport, FeedbackState and `shared/ui/documents/pdf-viewer/pdf-viewer.html`. Keep PDF actions in the host header. |
| Report Manager | `modules/reporting/tenant-reports/pages/tenant-crystal-report-manager-page/tenant-crystal-report-manager-page.html` manages versions and grants with PageHeader and MyDataGrid. Its management filters remain separate from report parameters. |
| Tenant consumers | `modules/accounting/ledger-setup/pages/fiscal-years-page/fiscal-years-page.html` and `modules/reference-data/geographical-information/address-types/pages/address-types-page/address-types-page.html` supply labels, permitted keys and report identity to TenantReportView. |

Angular 22.2.3 and PrimeNG 22.1.4 are installed. PrimeNG MCP was unavailable.
Use the existing adapters and their public inputs. No new PrimeNG behavior,
theme override or catalog permission is required.

#### Implementation and acceptance

The global form was extracted once into `shared/ui/layout/report-criteria`.
GlobalReportCriteria and TenantReportView use that public component. Projection
keeps typed fields with their form owner. The sidebar permits wrapped selected
captions and uses one action row in short, wide panels. ReportWorkspace bounds
the document and the shared FeedbackState adapts to the actual panel height.
See [Angular content projection](https://angular.dev/guide/components/content-projection)
and [size containers](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/container-type).

Tenant Options parity was verified against the Countries consumer. With Criteria
visible in the default composition, the tab contains the two links supplied by
`PdfViewer.actionsTemplate` for Open PDF and Download, while the preview
contains no second toolbar. Embedded Fiscal Years and Address Types use
`externalActions=true`, so their host PageHeader owns those two preview links
and Options contains only the permission-gated source actions. When Criteria is
hidden, host-owned actions remain reachable in the PageHeader and source actions
remain in Options.

The Countries Management reference uses the same separation. It passes
`externalActions=true` to `GlobalReportView`, while Fiscal Years and Address
Types pass it to `TenantReportView`. Their PageHeaders own Open PDF and
Download. Each Options panel consequently contains Download source and Upload
report version only when the catalog rights allow them. TenantReportView reads
the source-lifecycle rights from the published catalog and keeps them separate
from the shared PDF actions.

| Area | Result on 2026-12-20 |
| --- | --- |
| Functional, live demo | Local Angular and API with the configured Crystal runtime, Company 1. The published Fiscal Years report returned HTTP 200, displayed three pages in Chrome and downloaded through the host header in each language. |
| Functional, controlled responses | Fiscal Years and Address Types with intercepted catalogs and render results. Hiding/showing preserves the draft without rendering. Enter submits trimmed values. A 503 shows Retry and repeats the same payload without another catalog request. Clear sends an empty filter object. A 403 offers no Retry. The Address Types PDF was a fixture. |
| Visual | Both tenant consumers passed 56 combinations of EN/AR, Light/Dark and 1440×823, 1364×700, 1091×560, 844×390, 768×900, 390×740 and 320×720. Compared with Countries at 1440×823, 844×390 and 320×720. The 260px panel, 16px gap, stacked 12px gap, selector inset, complete selected name, separated actions and centered, reachable feedback were checked. Desktop navigation was expanded and collapsed. The Countries built-client layout fixture passed all 20 cases. |
| Accessibility | Chrome keyboard checks covered the named combobox, ArrowDown, Escape, Enter and Tab through Search, Clear and Retry including 844×390. Alert and denial actions were checked separately. Screen readers, actual browser zoom and physical devices remain Not verified. |
| Scope | The manager grid, version and grant dialogs, pagination and other collection views were unchanged and were not re-certified. Hosted Angular rollout and company-specific grant isolation remain Not verified under FOLLOW-038. |
| Automated checks | 35 focused Angular tests passed. Lint, architecture, type-check, scoped Prettier and build passed. Build reports size warnings. Repository format and full check stop on 427 other files under FOLLOW-037. |

Reproduce the global layout with `node scripts/verify-country-report-browser.mjs --layout`
against a fresh build. The local review artifacts are in
`.codex-tmp/fy-accept-1220/report-ui/` including `view-ar.png`, `view-en.png`,
`fy-ar-dark-keyboard.png`, `matrix.log` and `live-final.log`. The fiscal manual
scenario W-09 records the repeatable tenant checks.

#### Hosted demo correction — 2026-12-20

The initial browser proof used Angular 4211 with API 7037. It did not establish
availability on Angular 4210 with the hosted ERP API. On that second path the
Company 1 catalog returned 200, but version 1 source download and render both
returned 503 `CrystalReport.SourceUnavailable`. The local version 1 file matched
the registered hash. The hosted API could not open a verified copy.

Uploaded the identical 12,288-byte FiscalYears.rpt through the hosted manager
as version 2 of the existing report. Confirmed Valid and current contract,
downloaded and compared the draft, published with the latest row version,
and verified the published source and unchanged grants. Synchronized the
verified file to the local private store under the active version's key.
Version 1 remains historical. Do not roll back without verifying its source
on the target host.

Chrome on 4210 used `https://shabanhrms.runasp.net` directly, with no request
interception. Both English and Arabic renders returned HTTP 200 application/pdf.
The page header downloaded three-page PDFs of 44,623 and 44,620 bytes respectively.
Submitting Code FY-2026 returned a one-page PDF. The local 4211/7037 path
also passed both languages again. Evidence in the same local review folder
includes `host-audit.log`, `host-repair2.log`, `host-confirm.log`, `host-en.png`,
`host-ar.png`, `filtered-en.pdf` and `local-v2.log`. This was a demo storage
repair. No application deployment, database schema change or new grant occurred.

#### Earlier catalog and publication checks

Angular tenant report verification on 2026-12-20 covered Fiscal Years and
Address Types. The shared TenantReportView now checks catalog loading,
denial, failure and empty results before inspecting document state. An idle
document cannot mask an empty catalog. A regression test covers failure
followed by successful empty retry without rendering. Both consumers returned
HTTP 200 and displayed their unavailable messages on the demo tenant.
Revision 13 adds the Fiscal Years managed-report evidence. The demo manager
accepted and published version 1 of `fiscalyears` after contract inspection.
The validated RPT has one 16-column `ReportData` table, no saved data, no SQL
expressions and no subreports. Crystal runtime health was `Healthy`, Arabic and
English API PDFs rendered successfully, and the Angular tenant report route
received the published document. The existing `admin` role in Company 1 now
has the report `Run` grant, saved through the manager API. The FY-FULL fixture
has no Company 1 membership. A Company 1 grant does not authorize companies 4 or 5. A
temporary unconfirmed runner was archived and its temporary role disabled.
Production publication, a non-admin role in the target tenant, device
rendering and cross-company checks remain open under FOLLOW-038.

The Step 01 W-09 follow-up reproduced a 2027-04-30 calendar boundary
returning as 01:00 during ReadSchema on Egypt Standard Time. The fiscal
provider now serializes its four DateOnly-derived columns with
DataSetDateTime.Unspecified. No other provider or registry entry changed.
The [fiscal evidence ledger](../../../accounting/features/fiscal-years/fiscal-years-evidence.md)
owns the demo verification. Local deployment discovery returned 503 and
the tenant catalog had no report versions.

| Field | Value |
| --- | --- |
| Feature | `crystal-report-manager` |
| API route | `/api/v1/crystal-reports` |
| Web route | `/administration/crystal-reports` |
| Mobile route | `N/A for manager administration; Countries consumes managed reports inside its existing route` |
| Review owner | `Codex` |
| Review date | `2026-08-23` |
| Required-file manifest | `documentation/modules/reporting/features/crystal-report-manager/required-files.draft.json` |
| Operating mode | `new feature` |
| Documentation state | `Draft` until runtime evidence exists; `Final` only after recipe registration and check mode pass |
| Applied reference | `countries` |

## Requirement manifest

| ID | Requirement | Source | API | Web | Mobile | Status |
| --- | --- | --- | --- | --- | --- | --- |
| R-01 | Manage Crystal reports in a User Manager-style administration page. | User request, 2026-08-23 | Management contract complete | Grid/dialog workflow complete | N/A | Complete |
| R-02 | Create a logical report by uploading an initial `.rpt` file. | User request, 2026-08-23 | Multipart create complete | Create dialog complete | N/A | Complete |
| R-03 | Download, externally edit, and upload immutable report revisions. | User request, 2026-08-23 | Private source storage and version endpoints complete | Download/upload/version actions complete | N/A | Complete |
| R-04 | Configure per-report role rights for the authenticated tenant and company. | User request, 2026-08-23 | Coarse claims plus company-scoped ACL complete | Permissions tab complete | N/A | Complete |
| R-05 | Publish a validated revision and retain older revisions for rollback/audit. | Agreed design, 2026-08-23 | Published-version pointer and append-only revisions complete | Version status and publish action complete | N/A | Complete |
| R-06 | Archive/delete reports without weakening the generic file security policy. | User request, 2026-08-23 | Soft archive and report-specific storage complete | Confirmation workflow complete | N/A | Complete |
| R-07 | Discover and import Crystal reports already deployed under entity folders. | User request, 2026-08-23 | Authenticated catalog/source adapter and tenant import complete | Existing-report catalog/import dialog complete | N/A | Complete |
| R-08 | Make Countries and other entity report screens list and run the manager-owned published versions. | User request, 2026-08-23 | Published-version render query, Run ACL, and internal runtime adapter complete | Countries and States use the managed catalog/render contract | Countries uses the shared authenticated catalog/render boundary with permission-aware composition | Complete |

## Evidence register

| Evidence ID | Claim | File and symbol | Verification |
| --- | --- | --- | --- |
| E-01 | The Crystal runtime exposes path-safe deployment discovery and a separate dedicated `.rpt` inspection boundary. Catalog discovery performs bounded filesystem/signature/hash eligibility only; the managed import pipeline performs Crystal SDK inspection before private storage, reads SummaryInfo title/subject, and rejects saved data, subreports, missing managed parameters, or external database metadata. | `CrystalReportCatalogService.cs`; `CrystalReportInspectionService.cs`; `PrivateCrystalReportFileStorage.cs` | Reporting tests and x64 runtime build |
| E-02 | Existing RDLX ReportTemplates are tenant-scoped JSON definitions and must remain a separate feature. | `api/Modules/Reporting/ErpSystem.Modules.Reporting.Domain/Analytics/ReportTemplates/Entities/ReportTemplate.cs` | Source inspection |
| E-03 | Generic file validation intentionally blocks the compound-document signature used by current `.rpt` files. | `api/Modules/Platform/ErpSystem.Modules.Platform.Application/Files/Settings/FileSettings.cs` | Source and file-header inspection |
| E-04 | The Reporting API stores opaque immutable revisions under the application content root and delegates SummaryInfo extraction to the Crystal runtime endpoint. The temporary stream is disposed before the atomic move to its final storage key. | `PrivateCrystalReportFileStorage.cs`; `CrystalReportInspectorClient.cs`; `InternalReportInspectorController.cs`; `CrystalReportFileStorageTests.cs` | Source inspection, regression test, and modern API build |
| E-05 | The browser manager exposes create, versions, downloads, publish, access grants, and archive through one guarded route. | `CrystalReportManagerPage.tsx`; `services.ts` | Type checks, lint, Vitest, and production build |
| E-06 | Deployment-owned reports are discovered without exposing paths and are copied through the same inspection/private-storage pipeline with source-id and SHA-256 revalidation. | `CrystalReportCatalogService.cs`; `CrystalReportDeploymentSourceClient.cs`; `ImportDiscoveredCrystalReportCommandHandler` | Reporting tests and Crystal runtime build |
| E-07 | Entity report screens send only a managed report ID, language, and bounded filters. The Reporting API resolves the published RPT, enforces Run ACL, resolves one explicit data provider, obtains business truth through owning-module Contracts, and passes an explicit-schema DataSet plus source to the Crystal runtime. | `RenderCrystalReportQueryHandler`; `CrystalReportDataSource`; `ReferenceDataCrystalReportProviders`; `CrystalReportRendererClient`; `CrystalReportProfileRegistry`; `CrystalReportRenderService`; entity report pages | Reporting tests, runtime build, and web service contract test |
| E-08 | Mobile global geography screens use the Super Admin global Crystal catalog/render endpoints, while tenant/company screens continue using the managed tenant catalog; both validate catalog rows with Zod and persist only validated PDF bytes in temporary cache. | `mobile-react/src/platform/reporting`; geographic `*ReportView.tsx` components; `mobile-react/src/platform/auth/presentation/rbac/permissions.ts` | Mobile typecheck, architecture check, transport/authorization tests, and focused Jest suite |

## Read and list contract

The first manager list is server-owned and supports entity-key filtering, text search, lifecycle status, deterministic entity/display-name/ID ordering, explicit loading, retry, and empty states. The shared Grid footer is the only pagination control; the feature does not add a local pager.

## Grid and card contract

| Field | Grid | Card | Report | Sortable | Searchable | Responsive behavior |
| --- | --- | --- | --- | --- | --- | --- |
| Display name | Yes | Deferred | No | Yes | Yes | Ellipsis with accessible full text |
| Entity key | Yes | Deferred | No | Yes | Yes | Compact chip |
| Report key | Yes | Deferred | No | Yes | Yes | Monospace/technical text |
| Published version/status | Yes | Deferred | No | Yes | No | Status chip |
| Updated on | Yes | Deferred | No | Yes | No | Locale-formatted |

## Detail and write contract

Entity report selectors use `SummaryInfo.ReportTitle` as the Arabic name and `SummaryInfo.ReportSubject` as the English name. If the selected localized value is empty, the stable display/report key is the fallback. Managed templates declare a `Language` parameter that the runtime sets to `ar` or `en`; localization and RTL/LTR presentation remain explicit Crystal Designer concerns rather than runtime object mutation.

Create requires entity key, optional description, and an initial `.rpt`; the user never enters a display name. The Crystal runtime reads `SummaryInfo.ReportTitle` and `ReportSubject` during the mandatory managed inspection before private storage, while the normalized file stem is the stable technical key/fallback. Existing reports may also be imported from the deployment-owned `Reports` root using this fixed convention: every direct child folder is one entity (`Reports\\Countries`), its folder name is the source of the entity key (`Countries` becomes the canonical `countries` key), and only top-level `.rpt` files inside that entity folder are catalogued. Root-level reports and nested folders are ignored. Catalog listing deliberately avoids SAP native inspection so discovery cannot consume render capacity; it verifies path/name/size/OLE signature/SHA eligibility, and the normal create pipeline performs the authoritative Crystal inspection during import. A report filename must normalize to the entity key or begin with `<entity-key>-` (for example `Countries.rpt` and `Countries-WithStates.rpt`). The browser receives an opaque source ID and SHA-256 but never a file path; import re-resolves and hashes the source server-side, copies it into tenant-owned private storage only after inspection, and creates draft version 1 through the same create pipeline. Entity/report keys use one lowercase hyphenated grammar and are unique per tenant. Upload creates an immutable revision; it never overwrites the published source. Publish/archive/access replacement require the latest SQL Server row version. The server owns tenant, company, storage path, hash, and validation state. Report source files are private and downloadable only through authorized endpoints. Bulk actions, Card, Chart, and browser editing are excluded from v1 because they are not requested and would not improve the source-file workflow.

## Permission and lifecycle matrix

| State/action | View | Create | Edit | Archive | Restore | Bulk | Read-only |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Active/draft | View + report ACL | Create permission | Upload permission + ACL | `CrystalReports:Archive` | N/A | Excluded | Mutations denied |
| Active/published | View + Run ACL | Create permission | Upload creates draft revision | `CrystalReports:Archive` | N/A | Excluded | Run/download only when explicitly granted |
| Archived | Management permission | N/A | Denied | Idempotent archive | Deferred | Excluded | View history only |

## Integration register

The web management route belongs beside Users/Roles administration and requires `CrystalReports:View`; the Permissions tab reads with `CrystalReportAccess:View` and changes grants with `CrystalReportAccess:Edit`. The published-report catalog separately uses `CrystalReports:View`, and every mutation is guarded by its exact permission (`Create`, `Upload`, `Publish`, or `Archive`). The Reporting API derives tenant/company from the authenticated actor and evaluates role grants from the Platform database at request time. Browser and mobile consumers talk only to the versioned API; physical paths, tenant/company IDs, connection strings, SQL, storage keys, and the Crystal runtime URL are never client inputs. Managed report data is selected by registered `ICrystalReportDataProvider` adapters; business truth comes from the owning module through public Contracts/source boundaries, not cross-module DbContext access. The explicit-schema DataSet is then sent to the Crystal runtime, which has no ERP database connection. EN/AR, RTL, keyboard focus, icon labels, loading/error states, and direct callback permission guards are required. Crystal runtime inspection/catalog/rendering remains an internal server-to-server adapter boundary.

## Findings and handoffs

| ID | Severity | Finding | Evidence | Owner | Resolution |
| --- | --- | --- | --- | --- | --- |
| F-01 | Resolved | Caller-controlled public `report/info`, `report/generate`, and State-specific generation endpoints created a second data-access path inside the Crystal host. | Deleted public controllers/DB helpers; `RenderCrystalReportQueryHandler`; `InternalReportRenderController` | API | Removed the public path, browser API-key filter, runtime DB connection, SQL/view creation, and duplicated invoice QR endpoint. Managed Reporting is the only application path. |
| F-02 | Resolved | Deep `.rpt` parsing requires the SAP Crystal .NET Framework runtime. | `CrystalReportInspectionService.cs`; `CrystalReportInspectorClient.cs` | API | Isolated behind the internal runtime boundary instead of embedding SAP runtime dependencies in the .NET 10 modular monolith. |
| F-03 | Resolved | The runtime previously mixed HTTP controllers, filesystem catalog logic, Crystal SDK logic, business SQL, and unrelated QR behavior. | `Runtime/Inspection`; `Runtime/Catalog`; `Runtime/Rendering`; `CrystalReportGeneratorApi.csproj` | Crystal runtime | Runtime now has explicit internal services and only inspect/catalog/render responsibilities; obsolete DB/QR/CORS packages and source paths were removed. |
| F-04 | Resolved | Internal-key authentication was optional and could fail open when configuration drifted. | `InternalApiKeyAttribute.cs`; Reporting runtime clients | Deployment | The runtime is now fail-closed in every environment: a missing secret returns 503, an invalid/missing supplied key returns 401, duplicate key headers are rejected, and Reporting startup validation requires an effective key whenever `RuntimeBaseUrl` is configured. |
| F-05 | Resolved | The HR-to-Reporting ownership migration omitted runtime option binding, HttpClient BaseAddress/timeout configuration, and deployment discover/import handlers. | `DependencyInjection.cs`; `CrystalReportDeploymentSourceClient.cs`; Reporting commands/queries/controller | Reporting | Restored under Reporting ownership, bound `CrystalReports` options, configured typed clients, and added deployment source hash/permission tests. |
| F-06 | Resolved | Crystal execution had no complete production safety envelope around native execution, payload memory, datasource isolation, cleanup, readiness, and diagnostics. | Runtime execution gate, managed-source policy, bounded readers, request workspace, health endpoint, runtime diagnostics, Reporting clients/tests | Runtime + Reporting | Native SAP work is concurrency-gated; managed RPTs reject saved data/subreports/external connection metadata and allow only pushed ADO.NET XML; RPT/XML/PDF/catalog/inspection payloads are bounded; request temp directories are isolated and scavenged; readiness is deterministic; correlation and bounded operational logs are in place. |

## Runtime deployment contract

The manager never reads the deployment report filesystem directly. The Reporting API calls the deployed Crystal runtime at `CrystalReports:RuntimeBaseUrl` through typed HttpClients for inspection, deployment discovery/source copy, rendering, and readiness. The runtime has no authentication bypass: both processes require the same non-empty `CRYSTAL_REPORT_INTERNAL_API_KEY` (or a securely supplied `CrystalReports:RuntimeApiKey` on the Reporting side), and no secret belongs in committed configuration. Deploy the internal controllers plus runtime catalog/inspection/render services, execution gate, managed datasource policy, runtime settings, request workspace, diagnostics, correlation handler, and API-key filter, then restart both services. The runtime profiles are loaded from the shared contract artifact (`countries`, `states`, `districts`, `addresstypes`, `fiscalyears`); every new reportable entity requires a registered Reporting data provider/owning-module source and a matching shared contract artifact entry. Managed report definitions must use pushed ADO.NET XML data only, contain no saved data or subreports, and retain no database connection metadata. RPT/XML/PDF and runtime-response sizes are bounded, stale deployment hashes remain conflicts, and the internal readiness endpoint avoids unbounded SAP native initialization. The runtime worker must also be deployed without ERP SQL credentials/outbound database access. An entity without an approved provider/profile is rejected instead of accepting SQL, paths, connection details, tenant, or company from a client.

## Verification

| Layer | Command or check | Result | Date |
| --- | --- | --- | --- |
| Documentation | `./documentation/system/Generate-Documentation.ps1 -Check` | Passed before implementation and after final reconciliation | `2026-08-23` |
| API | Modern API build; full test project; EF pending-model check | Passed: 0 warnings/errors, 300 tests including private-storage, managed-data, runtime-client, and controller contract coverage; no pending model changes | `2026-08-23` |
| Web | architecture check, focused ESLint, normal/strict TypeScript, full Vitest, production build | Feature boundary clean; 64 files/221 tests passed. Repository architecture check still reports unrelated pre-existing findings. | `2026-08-23` |
| Legacy Crystal API | Visual Studio MSBuild x64, Debug and Release | Passed after unifying Crystal package references on `13.0.4003`; physical reports stay on the host | `2026-08-23` |
| Mobile | `npm run check`; focused managed-report transport and authorization tests | Countries managed-report consumer passes typecheck, lint, architecture, and the full Jest suite | `2026-08-23` |

## Final reconciliation

- [x] Every requested API/web requirement and the applied mobile Countries consumer have evidence and a final status.
- [x] API, web, and mobile consumers serialize the same managed catalog/render contract.
- [x] Intentional platform differences are written down.
- [x] Known reference-feature gaps were not copied as requirements.
- [x] Draft required paths include the applied mobile reporting boundary; final recipe registration remains deferred until the four canonical books and runtime deployment are reviewed.
- [x] Feature-focused API/web/mobile gates pass, with unrelated/pre-existing blockers recorded above.

## Hosted demo publication and cleanup — 2026-12-20

The ERP endpoint was https://shabanhrms.runasp.net and the renderer was https://crystalreport-generator.runasp.net. Web Deploy updated four Reporting assemblies and the Crystal generator assembly. Their downloaded bytes matched the staged files. No application settings or site-wide file replacement was deployed.

| Entity | Table key and published version | Detail key and published version | Removed versions |
| --- | --- | --- | --- |
| Fiscal years | fiscalyears v3 | fiscalyears-details v1 | fiscalyears v1 and v2 |
| Countries | countries-tests v5 | countries-details v1 | countries-tests v1 through v4 |
| States | states v1 | states-details v1 | None |
| Districts | districts v1 | districts-details v1 | None |
| Address types | addresstypes v1 | addresstypes-details v1 | None |
| System error logs | system-error-logs v1 | system-error-logs-details v1 | None |

The two cleanup transactions checked report identities, published pointers, validity and expected counts. Countries v4 had the same SHA-256 as v3. Both were superseded by v5 before removal. The old fiscal v1 file was absent from the host and its local managed copy was removed. Five superseded hosted files were matched against downloaded bytes and removed individually. A fresh database inventory found one published version per layout. Existing report grants and logical IDs were retained. The fiscal detail report inherited the existing Run grant. No new cross-company role assignments were made.

All 12 sources passed contract inspection and source hash checks. The two language and palette combinations produced 24 hosted PDFs. First-page header pixel checks found blue #1D4ED8 in English and orange #C2410C in Arabic for every layout. Two concurrent table requests returned 503 for districts and address types. Both succeeded on serial retry. Error logs used a no-match filter. These are administrative smoke tests, not certification for all role combinations, populated error logs or native mobile. The fiscal browser check used Angular on https://localhost:4210 against the hosted API. Both filtered downloads for FY-2026 had one page.

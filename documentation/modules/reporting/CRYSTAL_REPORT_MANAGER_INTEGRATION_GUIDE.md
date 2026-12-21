# Crystal Report Manager Feature Integration Guide

Use this guide whenever a new feature needs printable Crystal reports. It defines
where report definitions come from, how they become available to a tenant/company,
and how API, web, and mobile clients run them without knowing a filesystem path or
database connection.

This is the canonical integration contract for managed `.rpt` reports. The
[Crystal Report Manager review artifact](features/crystal-report-manager/crystal-report-manager-evidence.md)
contains the implementation evidence and current verification record.
The phased plan for AI-assisted design-time SQL View/schema generation is
[AI Report View Designer Implementation Plan](features/crystal-report-manager/AI_REPORT_VIEW_DESIGNER_PLAN.md).

## 1. Make the reporting decision first

Every feature review must record one of these decisions:

| Decision | Meaning |
| --- | --- |
| Required | The feature needs managed Crystal reports now and completes every integration step in this guide. |
| Deferred | Reports are expected later; record the missing dataset, template, permission, or deployment dependency. |
| Excluded | The feature has no printable-report workflow; record the reason. |

When the decision is `Required`, also record the reporting engine:

| Engine | Definition | Ownership |
| --- | --- | --- |
| Managed Crystal | Binary `.rpt` files, external Crystal editing, immutable versions, publish and per-report ACL | Crystal Report Manager |
| Server-managed browser templates | Editable RDLX JSON used by the browser designer/viewer | `ReportTemplates` / ActiveReports |

These are separate products. Do not mix their tables, feature keys, APIs,
permissions, lifecycle, designers, or source files. A feature may expose both only
when both have an explicit product requirement.

## 2. Source of truth and runtime flow

```text
Crystal host: Reports\<Entity>\<Entity>-<Variant>.rpt
          |
          | administrator discovers/imports
          v
Reporting API Report Manager: tenant-owned logical report + immutable versions
          |
          | publish one version + grant role rights for current company
          v
Feature report view: GET published catalog by entityKey
          |
          | POST report ID + language + bounded filters
          v
Reporting API: authorize -> resolve registered data provider -> resolve private RPT
          |
          | internal explicit-schema dataset + RPT
          v
Crystal runtime: validate entity schema profile -> render PDF
```

The browser or mobile app calls only the same-origin ERP API. It never calls the
Crystal host directly and never sends a report path, filename, SQL statement,
connection string, tenant ID, or company ID.

## 3. Identifiers, folders, and localized names

### Entity key

`entityKey` is the stable link between a business feature, the manager catalog,
the Reporting data provider, and the Crystal runtime schema profile. Use a
canonical lower-case key such as `countries`, `states`, or `employees`. Keep it
stable after reports have been imported.

The deployed Crystal source convention is:

```text
Reports\Countries\Countries.rpt
Reports\Countries\Countries-WithStates.rpt
```

Rules:

- `Reports` is the deployment-owned root;
- every direct child folder represents one entity;
- the folder name is canonicalized into `entityKey` (`Countries` -> `countries`);
- only top-level `.rpt` files inside that entity folder are discovered;
- root-level reports and nested directories are ignored;
- a normalized report file stem must equal the entity key or begin with
  `<entity-key>-`.

The file stem becomes the stable technical `reportKey`. Users select reports by
localized SummaryInfo, not by that technical key:

- Arabic name: `SummaryInfo.ReportTitle`;
- English name: `SummaryInfo.ReportSubject`;
- fallback: manager `displayName`, then the stable `reportKey`.

Set both SummaryInfo fields inside Crystal Reports before upload/import. They are
read automatically by the Crystal API; the manager form must not ask users to
retype them.

## 4. Manager lifecycle and permissions

The administration page is `/administration/crystal-reports`. It owns discovery,
import/upload, download for external editing, immutable version history, publish,
per-report access, and archive.

The lifecycle is:

1. Create by uploading an `.rpt`, or import an approved deployed source.
2. Store version 1 in tenant-private storage as a draft.
3. Uploading an edited report creates another immutable draft version; it never
   overwrites a prior or published file.
4. Each version has one explicit state: `Pending`, `Valid`, `Invalid`, or
   `NeedsRevalidation`. Validation evidence records the contract schema version and
   exact canonical fingerprint used for that decision.
5. An authorized operator may revalidate the same immutable stored bytes against
   the current entity contract. Deterministic incompatibility becomes `Invalid`;
   transient storage/runtime failures preserve the prior evidence.
6. Publish one version only when it is `Valid` against the current contract
   fingerprint. Uploading a corrected new version is the alternate recovery path.
7. Grant report rights to roles for the current company.
8. The feature catalog exposes only active, published reports the current user may
   run.

The manager obtains entity choices from `GET /supported-entities`; Web clients do
not maintain a second supported-key list or accept free-text entity creation.
`fiscalyears` is one optional supported entity. Selecting it does not require or
infer a current/selected Fiscal Year context for the manager itself.

Exact permissions are `CrystalReports:View/Create/Download/Upload/Publish/Archive`
and `CrystalReportAccess:View/Edit`. Per-report role rights remain `Run`,
`Download`, `Upload`, `Publish`, and access-edit rights. The Reporting API derives tenant and
company from the authenticated session and evaluates access server-side. A client
must never send either scope identifier.

`RowVersion` is required for publish, access replacement, and archive. Clients
must surface a stale-write conflict and reload rather than silently retry with old
state.

## 5. Public Reporting API contract

All routes are below `/api/v1/crystal-reports`:

| Method and route | Consumer | Purpose |
| --- | --- | --- |
| `GET ?entityKey={key}&search={text}` | Feature viewer | Published reports allowed for the current user/company |
| `GET /supported-entities` | Manager | Bounded registry-owned entity key, scope, filters and contract fingerprint metadata |
| `POST /{reportId}/render` | Feature viewer | Render the current published version as PDF |
| `GET /manage` | Manager | Paged tenant management list (`entityKey`, `search` ≤150, `status`, `page` default 1, `pageSize` default 10, max 50; archived rows opt-in) |
| `GET /manage/{reportId}` | Manager | Details, versions, and grants |
| `GET /deployment-candidates?entityKey={key}` | Manager | Discover approved deployment-owned `.rpt` sources |
| `POST /deployment-imports` | Manager | Copy a discovered source into private version storage |
| `POST` | Manager | Create from a multipart `.rpt` upload |
| `POST /{reportId}/versions` | Manager | Add an immutable version |
| `GET /{reportId}/download` | Manager/authorized user | Download the published source |
| `GET /{reportId}/versions/{versionId}/download` | Manager | Download one revision |
| `POST /{reportId}/versions/{versionId}/publish` | Manager | Publish with `RowVersion` |
| `POST /{reportId}/versions/{versionId}/revalidate` | Manager | Reinspect the same immutable source against the current contract under Upload permission/ACL |
| `GET`, `PUT /{reportId}/access` | Manager | Read/replace current-company role grants |
| `GET /grant-role-options` | Manager | Role choices for current-company access grants (`CrystalReportAccess:View`) |
| `DELETE /{reportId}` | Manager | Soft archive with `RowVersion` |

Global Platform Super Admin geography uses a separate read-only boundary. It
never enters the tenant/company report store or evaluates a tenant Reporting
entitlement:

| Method and route | Consumer | Purpose |
| --- | --- | --- |
| `GET /api/v1/global-crystal-reports?entityKey={countries\|states\|districts}` | Platform Super Admin | List importable deployment-owned reports for one allow-listed global entity |
| `POST /api/v1/global-crystal-reports/{sourceId}/render` | Platform Super Admin | Render after exact source ID and SHA-256 revalidation |

The global boundary requires the `super_admin` role and
`GlobalCrystalReports:View`. The server obtains global Reference Data through
the owning module's reporting Contract, applies bounded allow-listed filters,
and rejects an unsupported entity, stale source hash, or unavailable runtime.
The browser and mobile clients receive only an opaque source ID and hash; they
never receive a deployment path, tenant/company identifier, or connection data.

Render body:

```json
{
  "language": "en",
  "filters": {
    "NameEn": "Egypt"
  }
}
```

Language is `ar` or `en`. The generic boundary accepts at most 16 safe filter keys
with values up to 200 characters; the feature data provider must apply a smaller
allowlist for the selected `entityKey`. Unknown or unsupported filters fail
validation instead of becoming dynamic SQL.

Deployment discovery is intentionally lighter than managed report validation.
The runtime catalog checks the approved entity-folder/name convention, bounded
file size, OLE signature, and SHA-256 identity without opening every candidate
through the SAP Crystal SDK. Import then re-resolves and re-hashes the selected
source and routes it through the same mandatory inspection/storage pipeline as a
direct upload. This keeps discovery responsive and prevents catalog browsing from
consuming native render/inspection execution slots without weakening the managed
report policy.

## 6. Adding Crystal reports to a new feature

The implemented runtime baseline currently supports `countries`, `states`,
`districts`, `addresstypes`, and optional `fiscalyears`.
Use those profiles as evidence for the integration shape, but do not copy their
global reference-data scope into tenant/company-owned HR features.

### 6.1 Define the report contract

Before implementation, record:

- stable `entityKey` and allowed report file prefix;
- output row/table name and exact column names/types/nullability;
- allowed filter keys, matching rules, normalization, and maximum result size;
- required feature permission in addition to `CrystalReports:View` where needed;
- empty-result behavior and expected language/layout;
- whether reports are global, tenant-owned, or company-owned data.

For a global Platform feature, choose the global catalog/render boundary above,
register the entity in the server allow-list and runtime schema profile, and
record the Super Admin role plus `GlobalCrystalReports:View`. Do not add a
tenant ReportTemplate or `CrystalReports:View` gate to a global Reference Data
screen.

The report may format data, but it must not define data-access security. Tenant,
company, soft-delete, feature authorization, and filter rules belong in the owning
module source and the Reporting adapter.

### 6.2 Add the Reporting data provider

Add one `ICrystalReportDataProvider` implementation for the entity. The generic
resolver remains at
`api/Modules/Reporting/ErpSystem.Modules.Reporting.Infrastructure/Features/Analytics/CrystalReports/Persistence/CrystalReportDataSource.cs`;
it must not grow a feature switch. Current examples live in
`ReferenceDataCrystalReportProviders.cs` (public `IReferenceDataReportingSource`)
and `AccountingCrystalReportProviders.cs` (`fiscalyears`, public
`IAccountingReportingSource`).

The profile must:

- declare one stable `entityKey` and reject duplicate provider registration;
- obtain business data from the owning module through its public Contracts/source
  boundary rather than another module's DbContext;
- enforce tenant/company and feature visibility from trusted server context in the
  owning source;
- exclude archived rows according to the documented report contract;
- apply only approved filters and deterministic ordering;
- project only the documented report columns;
- emit one explicit-schema `ReportData` table;
- honor `CancellationToken` and enforce a bounded result size.

Every new reportable capability follows this provider pattern. Do not replace the
allowlist with reflection, arbitrary table names, user SQL, direct cross-module
DbContext access, or a client-supplied connection string.

### 6.3 Add the entity to the shared contract artifact

Add the entity (key, scope, `ReportData` table, `maxRows`, ordered columns with
type/nullability, filters, `Language` parameter) to
`api/Modules/Reporting/ErpSystem.Modules.Reporting.Contracts/Features/Analytics/CrystalReports/managed-crystal-report-contracts.v1.json`.
Reporting and `CrystalReportGeneratorApi` both load these exact bytes
(`CrystalReportProfileRegistry.CreateDefault()` reads the linked artifact); do not
edit `CrystalReportProfileRegistry.cs`. `CrystalReportRenderService` validates the
profile before binding data, and parity tests keep provider output equal to the
artifact.

The Crystal runtime receives a private source stream and explicit-schema data from
the Reporting API. It does not decide tenant/company scope and does not connect to
the ERP database.

A managed `.rpt` may declare a String/single-discrete parameter named `Language`.
Render sets it to the validated `ar` or `en` request value when present. Content
formulas may use it to select names, labels or visibility; it is not required for
API-owned direction. The shared runtime direction stage preserves Arabic design
coordinates and mirrors supported object coordinates for English before export,
with the historical center alignment and line policy. It never saves the RPT or
injects generic formulas. See current GCT-1 section30 and
RESTORE_DIRECTION_2026-11-03.md for the restored behavior and native proof limits.

### 6.4 Prepare and publish report files

1. Create the entity folder under the deployed Crystal `Reports` root.
2. Name every `.rpt` with the entity prefix.
3. Bind the report to the approved `ReportData` schema.
4. Add an optional string parameter `Language` when content formulas need the
   `ar` / `en` value. Use an Arabic-basis layout for the restored API direction stage.
5. Set SummaryInfo Title (Arabic) and Subject (English).
6. Deploy the Crystal host changes needed for the new runtime profile.
7. Import the candidate through Report Manager.
8. Publish the intended version.
9. Assign `Run` and any additional rights to the correct roles/company.
10. Sign out and back in only when coarse role claims changed; per-report grants are
   evaluated by the API from current persisted access.

Never create a database connection inside a managed report definition or expose
the deployment path to a client.

The managed runtime currently accepts one pushed-data report shape only:

- the report datasource must be Crystal `ADO.NET (XML)` using `crdb_adoplus.dll`;
- the report must contain no saved data;
- the report must declare the managed `Language` parameter;
- server name, database name, user name, password, and integrated-security
  metadata must be absent;
- subreports are not supported. A report that requires a subreport is rejected at
  inspection and is checked again immediately before render.

These rules are deliberate isolation boundaries, not compatibility limitations to
work around. If subreports are needed later, add an explicit pushed-data binding
contract for every subreport before enabling them; never fall back to a Crystal
database login.

## 7. Web feature integration

### 7.1 Angular

**Every embedded Crystal report must use the existing Reporting viewer and the
same shared criteria form.** A screen supplies its entity, approved filter keys,
localized captions and access policy. It keeps its current PageHeader and filter
toggle. Reuse the viewer's PDF action template once. Report Manager owns catalog
management, versions and grants. Its management grid is separate from the form
used to run a report.

| Reference consumer | Reporting owner | Approved criteria |
| --- | --- | --- |
| Countries | GlobalReportView through GlobalReportCriteria | NameAr and NameEn |
| Address Types | TenantReportView | NameAr and NameEn |
| Fiscal Years | TenantReportView | Code, NameAr and NameEn |

Both viewers compose `ReportWorkspace` and
[`ReportCriteria`](../../../web-angular/src/app/shared/ui/layout/report-criteria/report-criteria.html).
The latter owns the sidebar FormContainer, report ReferenceField, submit and
reset icons, labels, busy and conflict states. Use the optional `reportEntity`
slot for an entity picker and the default slot for typed fields. Signal Forms,
filter conversion, catalog selection and service calls remain with the viewer.
Preserve the search-free System Error Logs view and permission-gated source actions.

Reject a second form shell, feature-specific padding, local replacement selector,
duplicate buttons or a second PDF toolbar. Correct recurring layout problems in
the shared owner. Exercise a global and a company report in both directions,
including a short window. Verify the complete selected name, keyboard submission,
reset, hide/show without another render and reachable feedback. Catalog Retry
reloads the catalog. Document Retry repeats the applied filters. A denial offers
no retry. Record real PDF and simulated failure evidence separately in the
[manager ledger](features/crystal-report-manager/crystal-report-manager-evidence.md).

Embedded report consumers use the same host-header variation. Countries uses
`GlobalReportView`, while Fiscal Years and Address Types use `TenantReportView`.
Each sets `externalActions=true`, so the host PageHeader receives the PdfViewer
Open PDF and Download links. The sidebar Options tab remains reserved for
permission-gated source management and shows Download source and Upload report
version when the tenant catalog grants those actions. Keep source management
separate from preview actions and require the catalog rights and lifecycle
callbacks before exposing either source action.

### 7.2 Next.js

Use `useManagedReportAvailability`, `crystalReportService`, and
`ManagedCrystalReportView` from the public Reporting exports at
`web-next/src/modules/reporting/public`. The lower-level `ReportViewer` comes
from `web-next/src/shared/reporting`; scope and authorization remain owned by
the public boundary:

- tenant reports use `crystalReportService.listPublished(entityKey)` and
  `crystalReportService.render(reportId, { language, filters })`;
- global Reference Data reports use `crystalReportService.listGlobal(entityKey)`
  and `crystalReportService.renderGlobal(report, { language, filters })`;
- `useManagedReportAvailability('tenant')` requires
  `CrystalReports:View` plus an accessible `reporting` module;
- `useManagedReportAvailability('global')` requires `super_admin` plus
  `GlobalCrystalReports:View` and never queries tenant entitlements;
- shared `ReportViewer` for the PDF workflow.

Use a stable scope-aware query key:

```ts
["crystal-reports", scope, entityKey]
```

Build the report selector from the manager response. For RTL/Arabic use
`summaryTitle`; for English use `summarySubject`; then fall back to `displayName`
or `reportKey`. Keep the full selected catalog item in the view so the render
contract remains scope-aware:

- tenant scope calls `crystalReportService.render(selectedReport.id, {
  language, filters })`; the selected report ID is used in the tenant route and
  the body contains only the language and feature-approved filters;
- global scope calls `crystalReportService.renderGlobal(selectedReport, {
  language, filters })`; the service derives the global route source ID from the
  selected catalog item and sends its `entityKey` and `rowVersion` as
  `expectedSha256`, followed by the language and approved filters in the body.

Clients never invent report paths, source IDs, hashes, or filenames.

When Report is an `AppMultiView` view, configure it as a non-list surface: it owns
no list pagination and must be able to render before list rows exist. The current
pattern is `paginate: false` and `renderWhenEmpty: true` where those options are
available.

The Report option is hidden while the scope gate is loading or denied. If an
already-selected Report loses authorization, the feature returns to Grid and
rejects the view change. `ManagedCrystalReportView` repeats the guard and passes
`enabled: false` to React Query while loading or denied, so direct routes and
stale UI state cannot call a catalog or render endpoint.

The retired public `report/info` and `report/generate` endpoints no longer exist.
Managed reports never send `ReportPath`, `ReportFileName`, or
`NEXT_PUBLIC_REPORT_API_URL`.

## 8. Mobile feature integration

Mobile must use the same Reporting API published catalog and render endpoint as web. The
first mobile Crystal consumer (Countries) introduced the shared reporting
boundary; every other feature consumes reports only through its curated public
API at `mobile-react/src/platform/reporting`:

- `crystalReportsApi.listPublished(entityKey)` parses
  `GET /api/v1/crystal-reports?entityKey={key}` with
  `publishedCrystalReportsSchema`;
- `crystalReportsApi.render(reportId, { language, filters })` posts the same JSON
  body as web and returns the raw PDF bytes. It uses an authenticated axios
  request with `responseType: 'arraybuffer'`, a dedicated long timeout, an
  `application/pdf` accept header, and stays allowed while the tenant is
  read-only because rendering is a read workflow;
- Zod contracts live beside the service; features must not re-declare or loosen
  them;
- the mobile permission catalog must include `CrystalReports:View`. Feature
  composition hides Report mode without that permission, and the report component
  repeats the guard before mounting a catalog query.
- global Platform geography uses `crystalReportsApi.listGlobal(entityKey)` and
  `renderGlobal(sourceId, { entityKey, expectedSha256, language, filters })`.
  Its screen is already Super Admin-scoped, so it does not require a tenant
  Reporting entitlement or the tenant `CrystalReports:View` claim; the API still
  enforces the role and `GlobalCrystalReports:View` permission.

The business feature keeps one stable query key such as

```ts
["countries", "reports", "catalog"]
```

and owns only:

- its `entityKey`;
- localized report selection (Arabic uses `summaryTitle`, English uses
  `summarySubject`, falling back to `displayName`);
- allowed filter controls;
- PDF loading/error/empty/open/share experience.

There is no static default report on mobile. An empty published catalog renders
a localized info state, and a catalog failure renders a warning with Retry; the
view never fabricates a fallback report entry.

The feature persists rendered bytes without changing the contract: native builds
validate the `%PDF-` signature, write to sensitive temporary cache, print/preview
through Expo Print, share through Expo Sharing, and dispose best-effort; web
builds wrap the bytes into an object URL for open/download and revoke it on
dispose.

The retired public `report/info` and `report/generate` endpoints and browser
`X-ApiKey` flow are not part of the runtime contract. Mobile never sends
`ReportPath`/`ReportFileName` or uses `EXPO_PUBLIC_REPORT_API_URL`; managed reports
need only the authenticated ERP API URL.

The shared mobile transport test must assert the exact feature `entityKey`,
catalog schema failure, render endpoint/body, PDF response type, long timeout,
read-only allowance, and authenticated Reporting API boundary. Feature tests separately
cover localized display-name selection and approved filter mapping.

The report view is independent from the table/card page and must not render its own
pagination. Never call the Crystal host, pass a filesystem path, or embed a
connection string from React Native.

## 9. Deployment contract

### Verify the active API and its private RPT storage

Record the browser origin, actual API origin, company, report and published
version with each result. The catalog reads database metadata. Rendering also
opens the private RPT in the API host's `CrystalReports:StorageRoot` and checks
its size and SHA-256 before invoking Crystal. Hosts sharing a database can
have separate private folders. A successful catalog, engine health check or
local PDF alone cannot certify the hosted viewer.

For `503 CrystalReport.SourceUnavailable`, test the published source download
with authorized Report Manager access on the failing host. Check file presence,
length and hash against the version. Restore the exact verified source using
the storage owner's recovery process or add a validated version to the existing
report on that host. Verify the draft download before publishing, keep grants
intact and ensure every API instance serving this database can read the active
version. Retest from the affected browser with the real render request and
downloaded PDF. Preserve private storage across deployments.

### Crystal runtime

The Reporting API calls the Crystal service configured by
`CrystalReports:RuntimeBaseUrl`. Inspection, deployment discovery, and rendering are
internal adapter endpoints. For production, configure the same strong
`CRYSTAL_REPORT_INTERNAL_API_KEY` in both services. The runtime is fail-closed:
there is no development bypass flag, and a configured `RuntimeBaseUrl` without an
effective API key fails Reporting startup validation. Do not commit the key.

The runtime safety ceilings are intentionally bounded: an `.rpt` and the pushed
XML dataset are each limited to 10 MiB; rendered PDF output defaults to 50 MiB;
the deployment catalog defaults to 1,000 entries. Response bodies are bounded
while streaming, including chunked responses without `Content-Length`. The public
upload boundary enforces its request size before model binding, and IIS keeps a
separate request-size ceiling above the combined default RPT + XML payload.

`GET /internal/reports/health` is an authenticated, deterministic readiness probe.
It verifies configuration, managed profiles, Crystal engine assembly presence,
and writable temporary storage, but deliberately does not instantiate
`ReportDocument`: SAP native initialization can block and must never make the
health endpoint itself unbounded. Real inspect/render calls remain protected by
the global Crystal execution gate.

Runtime operational events are written to a bounded rolling log under
`App_Data/Logs` (with a worker-temp fallback). Records contain only operation,
stable result code, correlation ID, and exception type. They never log report
data, report paths, API keys, connection metadata, or exception messages.

IIS denies direct static serving of `.rpt` files. Deployment sources are available
only through the authenticated source-id + expected-SHA256 endpoint. The runtime
does not own public logo/localization asset folders; branding and localized layout
belong to the managed `.rpt` and its explicit `Language` parameter.

As a deployment defense in depth, the Crystal worker identity/network segment must
have no ERP SQL credentials and no outbound database access. The runtime needs
only the internal HTTP path from the ERP host, its controlled report/storage
folders, temporary storage, and the installed SAP Crystal runtime.

Adding a new entity requires deploying the Reporting data provider/owning-module
source and the shared contract artifact entry together (deploy Reporting and
`CrystalReportGeneratorApi` together). Report content itself is then
imported/versioned/published through Report Manager. An unreachable runtime or
internal authentication/configuration failure is a service-availability failure;
an unknown entity/filter/schema is a validation/unsupported-contract failure.

## 10. Verification matrix

API tests must prove:

- published catalog isolation by tenant/company, role, `entityKey`, lifecycle, and
  `Run` right;
- management and per-report permission enforcement;
- allowed filters, rejected filters, scope, soft-delete, deterministic order, and
  empty datasets;
- exact dataset table/column schema and nullability;
- unsupported entity/profile behavior;
- rejection of saved-data, external-connection, and subreport `.rpt` definitions;
- bounded RPT, XML, catalog, inspection, and rendered-PDF payload handling;
- stale deployment source/hash conflict preservation;
- runtime correlation propagation, fail-closed internal authentication, and
  readiness behavior;
- render adapter timeout/failure mapping and valid PDF response;
- immutable versions, publish concurrency, access replacement, and archive.

Client tests must prove:

- the catalog uses the exact `entityKey`;
- Arabic selects Title and English selects Subject with documented fallbacks;
- only report ID, language, and approved filters are sent;
- loading, empty, permission, catalog failure, render failure, and retry states;
- the report view has no list pagination;
- no direct Crystal-host URL/path contract exists.

Run the normal API, web/mobile, and documentation quality gates after the focused
tests.

## 11. Definition of done

A feature's managed Crystal reporting is complete only when:

- [ ] the review records Required/Deferred/Excluded and the chosen engine;
- [ ] one stable `entityKey` is used by folder, manager, dataset, runtime, and client;
- [ ] report columns and filter allowlist are documented;
- [ ] the Reporting data provider matches the shared contract artifact entry;
- [ ] SummaryInfo Title and Subject provide Arabic and English names;
- [ ] at least one validated version is imported/uploaded and published;
- [ ] current-company role grants include `Run` for intended users;
- [ ] web/mobile uses the shared Reporting API catalog/render contract;
- [ ] tenant/company, lifecycle, permission, concurrency, and failure tests pass;
- [ ] both services are deployed/configured when runtime code changed;
- [ ] the feature documentation links to this guide and records evidence.

Do not mark a report view complete because an `.rpt` exists on disk. It is
available to a feature only after the manager owns a published version, access is
granted, and the shared contract artifact supports its `entityKey`.

## 12. Implementation anchors

- Public controller:
  `api/Modules/Reporting/ErpSystem.Modules.Reporting.Presentation/Features/Analytics/CrystalReports/V1/CrystalReportsController.cs`
- Application contracts and handlers:
  `api/Modules/Reporting/ErpSystem.Modules.Reporting.Application/Features/Analytics/CrystalReports`
- Dataset provider:
  `api/Modules/Reporting/ErpSystem.Modules.Reporting.Infrastructure/Features/Analytics/CrystalReports/Persistence/CrystalReportDataSource.cs`
- Entity data providers:
  `api/Modules/Reporting/ErpSystem.Modules.Reporting.Infrastructure/Features/Analytics/CrystalReports/Persistence/ReferenceDataCrystalReportProviders.cs` and
  `.../AccountingCrystalReportProviders.cs`
- Shared contract artifact:
  `api/Modules/Reporting/ErpSystem.Modules.Reporting.Contracts/Features/Analytics/CrystalReports/managed-crystal-report-contracts.v1.json`
- Internal runtime profile loader:
  `api/CrystalReportGeneratorApi/Runtime/Rendering/CrystalReportProfileRegistry.cs`
- Internal runtime renderer:
  `api/CrystalReportGeneratorApi/Runtime/Rendering/CrystalReportRenderService.cs`
- Managed datasource isolation policy:
  `api/CrystalReportGeneratorApi/Runtime/CrystalReportManagedSourcePolicy.cs`
- Runtime limits, execution gate, request workspace, and diagnostics:
  `api/CrystalReportGeneratorApi/Runtime/CrystalReportRuntimeSettings.cs`,
  `api/CrystalReportGeneratorApi/Runtime/CrystalReportExecutionGate.cs`,
  `api/CrystalReportGeneratorApi/Runtime/CrystalReportRequestWorkspace.cs`, and
  `api/CrystalReportGeneratorApi/Runtime/CrystalRuntimeDiagnostics.cs`
- Internal deployment catalog:
  `api/CrystalReportGeneratorApi/Runtime/Catalog/CrystalReportCatalogService.cs`
- Internal render adapter:
  `api/CrystalReportGeneratorApi/Controllers/InternalReportRenderController.cs`
- Web routes and Reporting module service:
  `web-next/src/config/api/crystalReports.ts` and
  `web-next/src/modules/reporting/crystal-report-manager/services.ts`
- Applied web consumers:
  `web-next/src/modules/reference-data/geographical-information/{countries,states,districts,address-types}/reports` and
  `web-next/src/modules/accounting/fiscal-years/reports/pages/FiscalYearReportPage.tsx`
- Mobile shared service and schemas:
  `mobile-react/src/platform/reporting/data/remote/crystal-report-remote-data-source.ts` and
  `mobile-react/src/platform/reporting/data/remote/crystal-report-schemas.ts`
- Applied mobile consumers (all compose `ManagedCrystalReportView` and
  `useManagedReportAvailability` from `@/src/platform/reporting`):
  `CountryReportView`, `StateReportView`, `DistrictReportView`
  (`mobile-react/src/modules/reference-data/geography/*/presentation/components/`),
  `AddressTypeReportView` (`.../reference-data/addresses/address-types/...`), and
  `FiscalYearReportView` (`mobile-react/src/modules/accounting/fiscal-years/presentation/components/`)
- Manager administration page:
  `web-next/src/modules/reporting/crystal-report-manager/CrystalReportManagerPage.tsx`


## Command design connection clarification — 2026-11-03

Active GCT-1 accepts design-time database connection metadata for a single RPT
table/Command and passes scoped API rows directly to that table at runtime. The
RPT alias may differ from the transport ReportData table name; fields and managed
parameters must still match. A design connection does not authorize database access
from Crystal. See global-crystal-template-management/COMMAND_PUSH_DATA_2026-11-03.md
for exact policy and unverified native acceptance. DEF-028 preparation stays Deferred.


## Complete design-connection ignore — 2026-11-03

GCT-1 now ignores all design connection properties, including password, during
inspection/render admission. It binds API rows to one named table/Command; no
connection is supplied by the rendering code. The obsolete credential receipt flag
is omitted/ignored. Fields/parameters and other managed source checks still apply.
An RPT with no table/fields needs an actual report design before it can display rows.
See CONNECTION_IGNORE_2026-11-03.md under global-crystal-template-management and
the feature section25 for exact user-file/host evidence and remaining native proof.


## Saved data and connections are not upload gates — 2026-11-03

Current GCT-1 accepts saved report data and design connections. They are not
inspected/rejected, and the designer does not have to remove them before upload.
The renderer binds the current API table even when empty, without design SQL
fallback. Actual native empty/filter/cache behavior remains FOLLOW-024/PROD-028.
Stored/downloaded source bytes remain original; RISK-019 records their contents.
Current scope and technical receipt: CONTAINER_DATA_2026-11-03.md / feature section26.


## Language binding clarification — 2026-11-03

Language is optional in the RPT. The ERP render request still supplies ar/en;
Crystal sets it only when the report defines a compatible String/single-discrete
parameter. Reports without parameters do not need designer changes for this value.
See active GCT-1 OPTIONAL_RPT_LANGUAGE_2026-11-03.md and section27 for exact rules
and outstanding native acceptance. Prior mandatory RPT instructions are superseded.


## Viewer publication policy — 2026-11-03

The viewer lists and renders explicitly published, active managed global versions
only, including for Super Admin. Merely placing an RPT in the Crystal deployment
folder does not publish it. Use Register existing reports, inspect/register, then
Publish in Report Manager. Drafts and archived templates remain management-only;
uploading a new draft keeps the existing published version in use. Company grants
and source-download permissions still apply. Publish ErpSystem.Api for this fix.
Canonical evidence: current GCT-1 feature section29 and published-viewer-catalog receipt.


## Restored layout and retained Summary Info names — 2026-11-03

Current GCT-1 section30 restores English mirroring of an Arabic-basis RPT, centered
field/text alignment and the legacy line/drawing policy before PDF export.
Language is already in the render request; layout does not require an RPT formula
or parameter. Content localization may still use optional Language formulas.
SummaryInfo.ReportTitle is the Arabic selector name and ReportSubject the English
name, with displayName fallback. No original RPT save or metadata rewrite occurs.
Publish CrystalReportGeneratorApi and compare actual AR/EN PDFs; native visual
acceptance remains FOLLOW-024/PROD-028, not inferred from contract tests.


## Confirmed duplicate upload exception — 2026-11-04

In Angular New report, the same normalized RPT filename within the same entity
prompts before any write. Replace and publish inspects the new source and publishes
its next immutable version atomically, removing the previous publication while
retaining its history, identity, ACLs and View. Cancel changes nothing; failures
preserve the previous publication. Requires Upload and Publish plus current entity
and report authority. Unpublished version labels include version/date; original
files are never renamed. Ordinary nonduplicate creation and explicit Versions
uploads still create drafts. Publish ErpSystem.Api and updated Angular assets for
this change; no additional Crystal runtime change or schema migration is needed.
Current GCT-1 section32 and duplicate-replacement receipt own implementation proof;
actual hosted/native acceptance remains FOLLOW-024/PROD-028.

Official references reviewed: [PrimeNG Button severity](https://primeng.dev/button#severity)
and [ASP.NET Core combined authorization policies](https://learn.microsoft.com/en-us/aspnet/core/security/authorization/policies?view=aspnetcore-10.0).

## Vertical lines remain visible when mirroring — 2026-11-04

Current GCT-1 section33 supersedes the old English vertical-line suppression.
Arabic keeps design coordinates. English mirrors both X endpoints of vertical
and horizontal lines through an atomic RAS clone/modify, retaining Y, cross-section
attachments, style and the template's own suppression. Existing language requests
are sufficient. No formula, RPT re-upload or publication change is required for
this renderer correction. Publish CrystalReportGeneratorApi.

Actual local native AR/EN fixture PDFs and SDK geometry/HTTP gates pass; broader
hosted acceptance remains FOLLOW-024/PROD-028. Current evidence is the feature's
verification/vertical-lines/verification.json. Stored RPT sources are unchanged.


### Shared Angular sidebar and pagination — 2026-11-04

Report Search and Options now share horizontal sidebar tabs. Open/Download use the
original PdfViewer actions template; the iframe retains its preview area. Shared
ContentTabs corrects RTL with active-border tokens. All manager grids now enable
the same existing recordNavigation input as Countries; CollectionFooter is unchanged. Canonical web profile section35
and verification/sidebar-actions/ own current evidence. Deploy Angular together
with ErpSystem.Api generated UI catalog for reports.viewerOptions; Crystal service
unchanged. FOLLOW-024/PROD-028 retain remaining hosted acceptance.

### Tenant report sidebar actions — 2026-12-20

Tenant viewers now follow the same shared tab layout as Countries reports. The
Criteria tab retains the report selector, report filters and Search/Clear. The
Options tab receives the existing PdfViewer actions template for Open PDF and
Download. When Criteria is hidden, the same template remains inline in the
document area so Open PDF and Download are still reachable. `ReportWorkspace` owns the tab strip and projected sidebar panels,
while `ReportCriteria` remains the shared owner of report selection and form
controls. The change is Angular-only and has no API, database, Crystal runtime,
Next.js or Mobile contract impact.

## Global manager column-filter integration — 2026-11-04

Angular main catalog now uses the Countries MyDataGrid column-filter API. Six
server fields, bounded authenticated POST /manage/query and unchanged GET/scope
are documented in global-crystal-template-manager API/web section36. Publish
Angular and ErpSystem.Api together; Crystal runtime unchanged. Technical receipt:
features/global-crystal-template-manager/verification/column-filters/verification.json.
Full API solution gate has one unchanged Platform message-log failure, with a
passing isolated diagnostic; overall hosted acceptance remains FOLLOW-024/PROD-028.

## Print palettes and report layouts — 2026-12-20

The global and tenant Angular render services read the current ThemeService palette on each request. The PDF uses light paper in either display mode. Changing the application palette takes effect on the next render. A downloaded PDF keeps its captured colors. The existing report selector switches between separately published table and detail layouts. Keep the report identity, permission checks, filters and download path independent of color.

| Boundary | Behavior |
| --- | --- |
| Render | Optional JSON field `palette` accepts green, blue, orange, navy or monochrome. Missing input preserves template colors when the policy needs an application palette. |
| Management | POST `/api/v1/crystal-reports/{id}/color-theme` or `/api/v1/global-crystal-reports/manage/{id}/color-theme` with rowVersion and colorTheme. Publication permissions, actor scope, report rights and optimistic concurrency apply. There is no separate Angular policy editor. |
| Storage | Migration `20261220172350_AddManagedReportColorTheme` preserves original styling for existing rows. New reports default to application. Both pre-existing demo publications explicitly switched to application. Fixed palettes, original and black-white are available through the API. Company mode reads CrystalReports.CompanyPalettes by tenant and company, falling back to the requested palette and then original. |
| RPT design | Use Crystal color formulas named ErpHeader, ErpOnHeader, ErpBand, ErpStripe, ErpText, ErpAccent and ErpMuted in the section background and object font conditions. The generator changes only these formulas on the temporary document, using server-owned RGB constants. An RPT without these bindings retains its own design. |

The demo cleanup was a one-time maintenance operation. The application continues to enforce append-only versions. The report archive action still targets the entire report. Never package private App_Data in an application deployment.

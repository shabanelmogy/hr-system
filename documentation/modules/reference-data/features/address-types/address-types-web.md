# Address Types Next.js Implementation Profile

## 1. Route and public boundary

The thin App Router page at `/basic-data/address-types` renders the company-scoped
Address Types feature public API. Navigation and route access require
`AddressTypes:View` plus an active company context.

## 2. Transport and types

Feature types model list/detail/request/bulk/page separately. The service sends
one-based query values, exact create/update/bulk envelopes, and normalizes names
by trim. It never sends `companyId`; the authenticated active-company actor is
authoritative. Address Type keys remain stable feature-owned keys; a successful
company switch clears the full query cache before refetching under the new actor.

The shared name schema accepts 2-100 printable Unicode characters, including
spaces, digits, punctuation, and mixed scripts, and rejects control characters
and line breaks.

## 3. Server list

One controller owns zero-based page, page size, status, visible search column and
operator, sort and selected bulk IDs. Grid and Cards use API data only; no client
filtering or fake fallback. Background fetching preserves visible rows.

## 4. Grid

Grid displays English/Arabic names, active-address count, creation date, status,
and guarded view/edit/archive/restore actions. Only Name EN/AR and Created On
sort requests are enabled. It owns server pagination and accessible criteria.

## 5. Cards and chart

Cards share the loaded server page and permit active selected rows for atomic
bulk archive. Chart summarizes only the loaded page and displays the matching
server total separately; it is non-paginated and exposes text alternatives.

## 6. Forms and lifecycle

View, Create and active Edit use the two-name contract. Development Add/Edit forms
may use the shared `MyForm` footer action to fill a feature-owned sample; the
action never submits and is excluded from production. Archive/bulk confirmations
stay open on failure; read-only and permission checks run in both visibility and
handlers. Archived rows restore through `AddressTypes:Restore`.

## 7. Import

Required Import uses the shared browser XLSX parser with exact
`nameAr,nameEn` headers, 5 MiB/100-row bound, preview and duplicate detection.
It submits `{addressTypes:[...]}` once. Ambiguous results lock resubmission until
the canonical list is refreshed.

## 8. Report

Required Managed Crystal Report lists published `addresstypes` catalog items,
selects localized SummaryInfo names, accepts only NameAr/NameEn filters and sends
report ID/language/filters through the shared report service. It owns no list
pagination.

## 9. Localization and access

Every Address Type string exists in EN/AR. Components use current direction,
native MUI keyboard/focus behavior and visible non-color status labels.

## 10. Realtime

`address-types` maps to the stable Address Type root query key. The notification
route remains `/basic-data/address-types`; server delivery is scoped to the active
company, and company switching clears stale cached company data.

## 11. Tests

Cover service/query serialization, permissions, report catalog/filter payload,
import parsing/duplicates/request body, and representative five-view wiring.

## 12. Verification

Run focused tests plus TypeScript, lint, architecture/build checks specified by
the web project, then record all results in the review artifact.

## 13. Intentional platform differences

Web has a dense Grid and dialog form; mobile has a touch Table and full-screen
form. They serialize the same business contracts.

## 14. Manual release

The manager-published Crystal report and `Run` ACL are operational prerequisites.

## 15. Reference fidelity

Address Types follows the current Countries flat-reference architecture and the
States multi-view composition: `PageHeader`, server `MyDataGrid` toolbar,
`EntityCard` card scaffold, chart viewport container, spreadsheet import card,
and managed report surface are reused rather than recreated. Domain adaptation
is limited to Address Type fields, exact routes/envelopes, permissions, and
Address Type-specific import/report contracts. Any intentional visual or
interaction difference must be recorded here before implementation.

## 16. Angular company workspace

The lazy Angular route and the Basic Data navigation entry use the same company
and `AddressTypes:View` policy. Grid, Cards and Chart share the server page and
query. The Grid reuses MyDataGrid and the shared record footer. Cards reuse
CardList, and the Chart reuses CollectionChartView. The Chart labels the matching
total and the page-only metrics separately; the language chart counts populated
Arabic and English fields independently. Create, view and edit use DialogPanel,
Signal Forms, shared TextField and FormCloseGuard. Archive, restore and atomic
bulk archive use the shared ConfirmationDialog. The bulk action is in PageHeader
so it remains reachable with filters closed. Angular does not expose the
development mock-fill action in this increment.

The shared SpreadsheetImportPanel projects workbook actions into PageHeader.
The Angular import validates printable names and duplicate names per language
before sending eligible rows. An uncertain response locks the current preview
and refreshes the list. TenantReportView composes ReportWorkspace, ReportCriteria
and PdfViewer and projects Open and Download into the same header. The selector,
search and reset come from the same sidebar as Countries and Fiscal Years.
The December 2026 Chrome checks used a controlled report catalog and render
responses for this consumer. They do not establish a published Address Types RPT. Reporting
module access and `CrystalReports:View` control its tab. The catalog and render
use the tenant endpoints; entity binding is `addresstypes` and approved filters
are `NameAr` and `NameEn`. No API or database change was needed.

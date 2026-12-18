# Company Message Logs — mobile profile

## 1. Ownership

Clean Platform feature domain/application/data/composition/presentation, thin guarded app route. No feature transport in UI.

## 2. Shared inventory

Current native ErrorLogsScreen/DetailModal, shared AppListScreen/AppDataTable/AppDataCard/AppFilterFormButton/AppModal/AppHtmlPreview and authenticated XLSX sharing.

## 3. Product scope

Native Table/Cards/detail/Excel Required, create/edit/resend/Report/Import/Chart/Tree Excluded. Same company read permissions.

## 4. Navigation

Administration > Message Logs /message-logs; typed route/manifest/guard/module launcher/breadcrumb/matrix together. No global mode/settings placeholder.

## 5. Listing

One shared server state Table/Cards, search/filter form/paging and status badge; same result both views.

## 6. Detail

Shared full-screen read-only modal with recorded metadata/subject/snapshot/fixed cause. Truncation/uncertain status truthful; no raw secret.

## 7. HTML

Existing reusable AppHtmlPreview with CSP/navigation block/disabled JS. Do not allow account actions/resources. No current template re-render.

## 8. Authorization

View list/detail; Export independent exact check and direct callback. Company guard and server active membership, no SuperAdmin bypass.

## 9. Offline

Online-only list/detail/export, no SQLite sensitive-body cache or outbox. Shared retry/error; no replay.

## 10. Transport

Zod unknown responses into domain contracts, endpoint literal leaves and ownership matrix, criteria strict request mapping, binary export guard.

## 11. State

Scope-keyed queries/selection remount; close detail on company/logout changes, never old body in another company.

## 12. Locale/layout

EN/AR/theme RTL, phone/tablet/fullscreen safe areas/internal scroll, technical LTR; physical behavior remains PROD-026.

## 13. Mock

No editor generator. Deterministic redacted attempt fixtures and allowed synthetic tests Required; no fabricated saved histories shown to real users.

## 14. Verification target

Contract/adapter/layer/ACL/offline/filter/detail/export cleanup/HTML tests, types/architecture/contracts/i18n/export. Five-point create/edit N/A, view/list/mock Required.

Catalog-only readiness correction (2026-10-27): the shared native permission
catalog now mirrors the already approved API/Web `MessageLogs:View` and
`MessageLogs:Export` constants. The exact backend/native permission parity test
passes. Declaring permission identifiers does not grant authority or implement
the queued native route/screen/export feature; the ordered execution gate below
is unchanged.

## 15. Acceptance

Mobile implementation is present under `src/platform/message-logs`, exposed as `/message-logs` via Administration. AppListScreen, AppDataTable, AppDataCard, AppFilterFormButton, AppModal and AppHtmlPreview are composed from Shared, following the native Email Templates and Error Logs references. The feature uses online-only scoped queries, checks View and Export independently, and aborts outstanding work on company switch. The Excel file is written to the shared sensitive cache, handed to the system share sheet and cleaned up after use. Full device and hosted acceptance remain tracked under PROD-026/027. The settings/purge workflow remains a separate queued child.

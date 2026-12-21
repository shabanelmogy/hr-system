<!-- GENERATED FILE. DO NOT EDIT. Source: recipe-manifest.json + templates/PHASE-02-web-client.template.md -->

# Accounting Chart of Accounts and Hierarchy Phase 02 - Next.js Client

## Purpose

Implement the canonical browser feature with one server-managed list state shared by all views.

Execution references:
`documentation/guides/web/architecture/frontend-architecture-reference.md` and
`documentation/guides/web/server-managed-feature-reference.md`.

## Required structure

- Thin App Router page importing the feature public API.
- Feature-owned types, runtime-independent query mapping, service, query hooks, page controller, views, forms, actions, and tests.
- Shared components only for domain-neutral layout, list controls, feedback, forms, navigation, and data display.
- Reuse established shared components through their public props; do not replace
  their tested product behavior with feature-local or library-default versions.
- Explicit route, API endpoint, permission, navigation, realtime, and translation registration.

## Read-path contract

- Keep search text, field, operator, status, feature filters, sort, page, and page size in one state owner.
- Reset to page zero when search, filter, sort, or page size changes.
- Convert the UI page base to the API page base exactly once.
- Use the server total for pagination and never client-filter a server page.
- Make unsupported sorting unavailable rather than displaying a nonfunctional affordance.
- Treat the API sort allow-list as a UI contract: every unsupported Grid column
  sets `sortable: false`, every supported field remains operable, and a focused
  column test prevents drift.
- Preserve criteria and lifecycle state across every approved view. Do not assume
  chart, report, import, or export exists unless its Required/Deferred/Excluded
  decision and data scope are recorded for this feature.

## UI and action checks

- [ ] Desktop and mobile-width browser layouts use the shared feature header and list controls.
- [ ] Existing reusable components and their tests were inspected before adding or replacing UI.
- [ ] Grid uses the shared `MyDataGrid`/`GridFooter` pagination unless an explicit product exception is recorded.
- [ ] Client and server Grids render the same shared record-navigation footer; server mode fetches an adjacent page only when navigation crosses a record boundary.
- [ ] Server-managed lists request one authoritative page, preserve the previous page while fetching, and never clamp against a loading/missing/unknown total.
- [ ] Shared-component changes preserve behavior and are verified against every known consumer.
- [ ] Search column, condition, input, and reset controls align and share control height.
- [ ] Grid options are the final toolbar item and own column visibility, density, status, archive, and restore actions where specified.
- [ ] Create, view, edit, archive, restore, and bulk actions follow permissions and read-only state.
- [ ] Bulk selection normalizes eligible unique IDs, rejects rather than truncates
      selections above the API maximum with localized feedback, and rechecks the
      limit inside the direct submit handler.
- [ ] Forms normalize and validate the same fields as the API without inventing server rules.
- [ ] Loading, background refresh, empty, no-results, and error states are distinct;
      background refresh preserves current rows/cards/charts and uses
      non-destructive progress instead of an initial-load skeleton/overlay.
- [ ] Realtime invalidation uses stable query-key prefixes.
- [ ] Every implemented optional view is registered and tested; no feature-owned
      Chart, Report, Import, or Export implementation is left unreachable.
- [ ] English, Arabic, RTL, keyboard access, and focus restoration are verified.

## Import checks

Apply these checks only when browser Import is Required. When it is Deferred or
Excluded, record that decision and do not register an empty Import view.

- [ ] Import registration uses the declared create permission and read-only guard;
      the shared Filter action is omitted when the view has no criteria bar.
- [ ] The Import submit callback independently enforces read-only and feature
      create permission, even when the parent view and submit button are already
      permission-filtered.
- [ ] Accepted extension/MIME, file size, workbook/sheet, required headers,
      duplicate headers, blank rows, and empty-file behavior are deterministic.
- [ ] Preview rows use the shared form schema and normalization, show localized
      row errors, and exclude local-invalid rows from submission.
- [ ] Relationship lookups have explicit permission, loading, empty, and error
      states and map display values to server identifiers without guessing.
- [ ] The service sends the documented typed bulk envelope, enforces the client
      limit, and treats the submitted valid batch according to API atomicity.
- [ ] Retry semantics distinguish local parse errors, stable API validation or
      conflict errors, and transient network failures.
- [ ] Success invalidates the canonical feature query-key root, clears stale
      selection, and preserves the expected active view.
- [ ] Tests cover parsing, headers, exact request body, direct submit authorization,
      limits, field-scoped
      duplicates, dependency lookups, permission/read-only state, API conflict,
      retry, invalidation, English, Arabic, and RTL.

Required browser Import follows one observable flow:
`idle -> parsing -> preview -> submitting -> succeeded | failed`. Row state is
`pending | invalid | submitted | uploaded | failed`. A retry submits only rows
the documented contract considers eligible and never silently turns an atomic API
failure into partial success.

## Evidence to capture

- Public route/API/permission/realtime/localization registrations.
- Exact query and mutation serialization tests, including named bulk envelopes.
- View/controller wiring, mutation invalidation, column allow-list, batch-limit,
  and permission/read-only behavior for direct handlers.
- Desktop/compact, EN/AR, RTL, keyboard, focus, loading/error/empty/retry evidence.

## Approved references

- **Accounting Chart of Accounts and Hierarchy cross-platform implementation contract:** `../modules/accounting/features/ledger-setup-coa-hierarchy/ledger-setup-coa-hierarchy-review.md` sections 3, 4, 6, 7
- **Accounting Chart of Accounts and Hierarchy Next.js implementation contract:** `../modules/accounting/features/ledger-setup-coa-hierarchy/ledger-setup-coa-hierarchy-web.md` sections 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14

## Source fingerprints

| Book | Section | SHA-256 |
| --- | ---: | --- |
| ledger-setup-coa-hierarchy-master | 3 | `a66ad7c3c9b494f404f637172362ed78b1c76af091f45a99860521d30a8c375a` |
| ledger-setup-coa-hierarchy-master | 4 | `05bac41db3281ad4c5ea3cf2ed7c68406adc8f5e052c6b1ff6d9e8052968c7a3` |
| ledger-setup-coa-hierarchy-master | 6 | `0e136b9be1db2000aff3498e1a96a0c01f114154be63ef9488d31f6c2f63a81e` |
| ledger-setup-coa-hierarchy-master | 7 | `f123283ecb53d7712400e14ab1399cd2260fb05e6a5de09ac74b41938cbc5395` |
| ledger-setup-coa-hierarchy-web | 1 | `5d964949b09c2af9b8d2c5469021dcfe3bb22b7dc385ba8a4c15c6985c6e77da` |
| ledger-setup-coa-hierarchy-web | 2 | `96c38a147cf9fa1df3f8d107a289a2715a59534406d04ab6208cfeeae228d140` |
| ledger-setup-coa-hierarchy-web | 3 | `519d6f25a7892fba8977b5ddf23217f827f80ca77b4c5a6c14db9378aaff7921` |
| ledger-setup-coa-hierarchy-web | 4 | `d28ac78a88cf789e15cc817a2be84d557e5cc33c723d75b1ccb74ffabdb5d766` |
| ledger-setup-coa-hierarchy-web | 5 | `f225df144da40125c4daada3e5c049292fdb0afa51a0a8a66c0c8f2d80d8ef0f` |
| ledger-setup-coa-hierarchy-web | 6 | `1ae7e7cba1fe02d56dc1e0f39ee2f17c0ac1af59af3eca8cc4bcac3e7169a956` |
| ledger-setup-coa-hierarchy-web | 7 | `6be1be76ec03e220c3a0f61ecccfd84959632e3ef4883f2e121c078cb4e2c6b5` |
| ledger-setup-coa-hierarchy-web | 8 | `d1847f446370d2d37dde9fec6fb57fd8731f7c700e413476fdc3965d94a75dca` |
| ledger-setup-coa-hierarchy-web | 9 | `24147c06c7cd56efd49842fb4f6c7d05ffad2577561a782f4914a5eae2467a03` |
| ledger-setup-coa-hierarchy-web | 10 | `33bb55239f23ddff10f381100cd21f83fa52864583d7496824b4cc9233aa02e2` |
| ledger-setup-coa-hierarchy-web | 11 | `b37e9ad791cc4313895df53a91c0fa3a7d4d1a86c5c3ef7628ba65c1f1bc271e` |
| ledger-setup-coa-hierarchy-web | 12 | `c1d6dd5013924c2f67afeb404ed8060c65cee180dee0ef8059c7afcc34d1807c` |
| ledger-setup-coa-hierarchy-web | 13 | `e40c96af424adae1c265767552d238004c62cd1bd41281d1d208bb822375e92a` |
| ledger-setup-coa-hierarchy-web | 14 | `ec65f9571736239b05e7beb12b8c206b8ea93367e8728648a67b3b9a420c1330` |

<!-- GENERATED FILE. DO NOT EDIT. Source: recipe-manifest.json + templates/PHASE-01-domain-api.template.md -->

# Accounting Chart of Accounts and Hierarchy Phase 01 - Domain and API

## Purpose

Build the server contract first so both clients consume one stable model.

Execution reference: `documentation/guides/api/API_FEATURE_DEVELOPMENT_WORKFLOW.md`.
The applied feature profile supplies evidence; the workflow supplies the mandatory
existing-system review, implementation order, and Definition of Done.

## Required decisions

- Entity fields, normalized values, nullability, relationships, uniqueness, and archive semantics.
- Separate list, detail, lookup, relation, and mutation contracts where their shapes differ.
- One-based API paging, maximum page size, default status, allowed sort columns, and deterministic tie-break.
- Search field and operator allow-lists, including negative-search null behavior.
- Stable validation, not-found, conflict, in-use, and authorization responses.
- Commit order for audit, persistence, background scheduling, notification, and realtime publication.
- Legacy replacement audit: controller/DI/source consumers, tests, and persisted
  background-job type compatibility. Remove dead service paths; retain old job
  executors only for an explicit queue/history drain window with no current producer.
- Concurrency closure for every parent/child lifecycle predicate. Identify every
  mutation that can change the predicate, make all participants use one database
  transaction-lock or constraint strategy, and define deterministic multi-lock
  ordering. A check followed by `SaveChanges` without shared serialization is not
  an atomic invariant.
- When Import is Required: exact endpoint, permission, request envelope, response,
  success status, batch limit, atomicity, and idempotency. Prefer a typed JSON bulk
  envelope when the client owns file parsing; use multipart only when server-owned
  file parsing is an explicit requirement.
- When Import is Required: field-scoped and ownership-scoped duplicate rules,
  case sensitivity, parent/dependency lookup behavior, stable row or batch errors,
  and audit/notification/realtime side effects.

## Implementation order

1. Domain entity and persistence configuration.
2. Contracts, errors, mapping, and validation abstractions.
3. Read and write stores with deterministic queries.
4. CQRS queries, commands, handlers, and validators.
5. Thin versioned controller with tenant and permission requirements.
6. Dependency injection, mapping scan, localization, and persistence registration.
7. Handler, architecture, controller, and integration-focused tests.

## Exit checks

- [ ] A client can implement the feature using only documented contracts.
- [ ] Mutations commit once and schedule side effects after a successful commit.
- [ ] Parent archive versus child create/update/restore and child archive versus
      grandchild create/update/restore races are covered by the same database
      invariant boundary and focused regression evidence.
- [ ] Bulk actions state limits, duplicate-ID behavior, atomicity, and idempotency.
- [ ] A Required Import documents one exact wire example and has a controller or
      service test that asserts its request envelope and success response.
- [ ] Required Import handler/store tests cover bounds, same-field duplicates,
      relationship validation, case-only persistence conflicts, atomic failure,
      commit-before-schedule ordering, and stable errors.
- [ ] Every externally visible error has a stable code and localized message.
- [ ] No superseded service/write path remains compiled without a verified consumer
      or an explicit persisted-job compatibility reason and removal condition.
- [ ] Tests cover default paging, search, sort, status, duplicates, archive guards, restore, and bulk behavior.

## Evidence to capture

- Exact route, permission, request/response examples, status codes, and stable errors.
- Handler transaction order and the store queries that close race-sensitive rules.
- Focused validator, handler, store, controller, localization, and side-effect tests.
- Migration/index impact or an explicit no-migration decision.

## Approved references

- **Accounting Chart of Accounts and Hierarchy cross-platform implementation contract:** `../modules/accounting/features/ledger-setup-coa-hierarchy/ledger-setup-coa-hierarchy-review.md` sections 3, 4, 6
- **Accounting Chart of Accounts and Hierarchy API implementation contract:** `../modules/accounting/features/ledger-setup-coa-hierarchy/ledger-setup-coa-hierarchy-api.md` sections 1, 2, 3, 4, 5, 6, 7, 8, 9, 10

## Source fingerprints

| Book | Section | SHA-256 |
| --- | ---: | --- |
| ledger-setup-coa-hierarchy-master | 3 | `a66ad7c3c9b494f404f637172362ed78b1c76af091f45a99860521d30a8c375a` |
| ledger-setup-coa-hierarchy-master | 4 | `05bac41db3281ad4c5ea3cf2ed7c68406adc8f5e052c6b1ff6d9e8052968c7a3` |
| ledger-setup-coa-hierarchy-master | 6 | `0e136b9be1db2000aff3498e1a96a0c01f114154be63ef9488d31f6c2f63a81e` |
| ledger-setup-coa-hierarchy-api | 1 | `e2c839e0c968b6e7aa5cba8ed03dde1391d48c46c58e89f1c2110a9798469a82` |
| ledger-setup-coa-hierarchy-api | 2 | `87bd5d39005d61ee4694d00f07e30730ddec526e89c8d0aa8f73eeb5f8e5ffcd` |
| ledger-setup-coa-hierarchy-api | 3 | `c4e6ad893b644815a5d8972947bcf8663530ea07ca1258c65312be0d5e03296c` |
| ledger-setup-coa-hierarchy-api | 4 | `15e04044817abaf732b102743de998a01f899fab8853ff9d16d15db02d217704` |
| ledger-setup-coa-hierarchy-api | 5 | `676be8796f9425327bae13950e4576b697bddafc25d70bab9d4e03f86aaca39e` |
| ledger-setup-coa-hierarchy-api | 6 | `1dad6abaf4053cbae29de52c9e946ea07662e8e14f6cf34b429947ba153195b9` |
| ledger-setup-coa-hierarchy-api | 7 | `37dd85f8257fd344cfc40f2b2fdfde77656a5c37f2022d95cb0b71d63f87b527` |
| ledger-setup-coa-hierarchy-api | 8 | `8dcb5ea99081e32bbd4095112efce6a07842e0058acdc680cf894f4f04a91f47` |
| ledger-setup-coa-hierarchy-api | 9 | `c8041457f1c06b0cd3ee0961ffa2e68f5affd8510f8853c775e43df1925fad8e` |
| ledger-setup-coa-hierarchy-api | 10 | `02d2500a6f0cb0635667a1c5b3b0e670591f6fe5ec57f20d05533ca9ad0af9de` |

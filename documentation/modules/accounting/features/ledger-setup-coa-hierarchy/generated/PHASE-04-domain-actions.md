<!-- GENERATED FILE. DO NOT EDIT. Source: recipe-manifest.json + templates/PHASE-04-domain-actions.template.md -->

# Accounting Chart of Accounts and Hierarchy Phase 04 - Domain Actions and Lifecycle

## Purpose

Reconcile every lifecycle action across API, browser, and mobile before considering the feature complete.

## Action ledger

For create, bulk create, edit, archive, restore, bulk archive, import, report, and child-management actions, record:

- Permission and read-only requirements.
- Eligible entity states and relationship guards.
- Confirmation and dirty-exit behavior.
- Request shape, normalization, validation, and maximum batch size.
- Transaction boundary, audit record, background job, notification, and realtime behavior.
- Shared concurrency resource/constraint for every dependency predicate, including
  all parent, child, restore, move, and bulk participants plus lock ordering.
- Cache invalidation and list-selection cleanup in both clients.
- Success, partial failure, all-or-nothing, idempotent, and retry outcomes.

## Exit checks

- [ ] UI visibility is not the only authorization boundary.
- [ ] Archived records cannot enter active-only flows.
- [ ] Restore behavior is explicit and tested.
- [ ] Bulk operations do not silently ignore invalid or duplicated identifiers.
- [ ] Client bulk selection cannot exceed the API maximum; oversized selection is
      rejected with feedback and the direct submit path rechecks it.
- [ ] Parent/child lifecycle races are tested or otherwise proven at the database
      boundary; isolated handler prechecks are not accepted as concurrency proof.
- [ ] Required Import distinguishes local-invalid rows from the submitted batch,
      states whether the submitted batch is atomic, and never reports partial
      success unless the API contract explicitly supports it.
- [ ] Import validates client limits before submitting and the API independently enforces its own limits.
- [ ] Import duplicate checks are field- and scope-specific, relationship lookups
      are explicit, retry behavior is safe, and any rejected-row download is
      separately classified as Required, Deferred, or Excluded.
- [ ] Client feedback uses stable server errors and localized fallback messages.

## Evidence to capture

For every action, record one row linking its direct client handler, permission
guard, API request, handler, transaction boundary, side-effect action, query-key
invalidation, success test, and failure test. Use `N/A` only with a reason.

## Approved references

- **Accounting Chart of Accounts and Hierarchy cross-platform implementation contract:** `../modules/accounting/features/ledger-setup-coa-hierarchy/ledger-setup-coa-hierarchy-review.md` sections 3, 4, 6, 7, 8
- **Accounting Chart of Accounts and Hierarchy API implementation contract:** `../modules/accounting/features/ledger-setup-coa-hierarchy/ledger-setup-coa-hierarchy-api.md` sections 6, 7, 8
- **Accounting Chart of Accounts and Hierarchy Next.js implementation contract:** `../modules/accounting/features/ledger-setup-coa-hierarchy/ledger-setup-coa-hierarchy-web.md` sections 6, 7, 8, 9
- **Accounting Chart of Accounts and Hierarchy Expo implementation contract:** `../modules/accounting/features/ledger-setup-coa-hierarchy/ledger-setup-coa-hierarchy-mobile.md` sections 9, 10, 11

## Source fingerprints

| Book | Section | SHA-256 |
| --- | ---: | --- |
| ledger-setup-coa-hierarchy-master | 3 | `a66ad7c3c9b494f404f637172362ed78b1c76af091f45a99860521d30a8c375a` |
| ledger-setup-coa-hierarchy-master | 4 | `05bac41db3281ad4c5ea3cf2ed7c68406adc8f5e052c6b1ff6d9e8052968c7a3` |
| ledger-setup-coa-hierarchy-master | 6 | `0e136b9be1db2000aff3498e1a96a0c01f114154be63ef9488d31f6c2f63a81e` |
| ledger-setup-coa-hierarchy-master | 7 | `f123283ecb53d7712400e14ab1399cd2260fb05e6a5de09ac74b41938cbc5395` |
| ledger-setup-coa-hierarchy-master | 8 | `cfe4488adb1d885caf5e88bd88918af449cf386dc42193605aaec5a028f2cdc7` |
| ledger-setup-coa-hierarchy-api | 6 | `1dad6abaf4053cbae29de52c9e946ea07662e8e14f6cf34b429947ba153195b9` |
| ledger-setup-coa-hierarchy-api | 7 | `37dd85f8257fd344cfc40f2b2fdfde77656a5c37f2022d95cb0b71d63f87b527` |
| ledger-setup-coa-hierarchy-api | 8 | `8dcb5ea99081e32bbd4095112efce6a07842e0058acdc680cf894f4f04a91f47` |
| ledger-setup-coa-hierarchy-web | 6 | `1ae7e7cba1fe02d56dc1e0f39ee2f17c0ac1af59af3eca8cc4bcac3e7169a956` |
| ledger-setup-coa-hierarchy-web | 7 | `6be1be76ec03e220c3a0f61ecccfd84959632e3ef4883f2e121c078cb4e2c6b5` |
| ledger-setup-coa-hierarchy-web | 8 | `d1847f446370d2d37dde9fec6fb57fd8731f7c700e413476fdc3965d94a75dca` |
| ledger-setup-coa-hierarchy-web | 9 | `24147c06c7cd56efd49842fb4f6c7d05ffad2577561a782f4914a5eae2467a03` |
| ledger-setup-coa-hierarchy-mobile | 9 | `cad20a851a0cfb4bc87ef03ac6baf5239d220d3b9ca3450a4f6b3f699f12a32f` |
| ledger-setup-coa-hierarchy-mobile | 10 | `dc9df5b0cb83c6ce8750b5bad42cfb9cb855023f0e4911db1894f6ae1b4dbe9a` |
| ledger-setup-coa-hierarchy-mobile | 11 | `d817d78bbc17999fdc80a7243a3f3e184d0885a4fd6dc15e42258a7ce6e9c9e1` |

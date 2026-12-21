<!-- GENERATED FILE. DO NOT EDIT. Source: recipe-manifest.json + templates/PHASE-05-integration-runtime.template.md -->

# Accounting Chart of Accounts and Hierarchy Phase 05 - Integration and Runtime

## Purpose

Prove the feature is connected to the running system, not merely implemented in isolated files.

## Integration matrix

Verify all applicable registrations:

- API endpoint versioning, authentication, tenant membership, permissions, dependency injection, validation scan, mapping scan, database context, localization, Hangfire, notification, and realtime.
- Web route, API proxy path, endpoint registry, route access, navigation, permissions, query keys, realtime query registry, translations, report route, and import dependencies.
- Mobile route file, typed route constant, route manifest, navigation, permissions, endpoint client, query keys, realtime registry, notification deep-link mapping, translations, report file handling, and device-safe layout.

## Runtime evidence

- [ ] API request and response samples match documented field names and paging metadata.
- [ ] Browser and mobile requests serialize the same shared filters and sort tokens.
- [ ] Every Required Import client sends the documented exact request body and
      resolves dependency lookups through an authorized registered endpoint.
- [ ] Import success uses the documented plural audit/notification/realtime action
      and refreshes normal feature caches; conflict and network paths remain retryable as specified.
- [ ] A successful mutation refreshes all open clients through their normal cache/realtime path.
- [ ] Notification action URLs land on authorized routes in both clients.
- [ ] Unauthorized, read-only, validation, not-found, conflict, and network failures render safely.
- [ ] Production build configuration does not rely on local-only URLs or secrets.
- [ ] Localization and RTL are tested in actual runtime layouts.

Capture configuration and registration evidence separately from behavior tests.
A file existing in the feature folder does not prove its route, DI, permission,
realtime, notification, localization, report, or Import integration is reachable.

## Approved references

- **Accounting Chart of Accounts and Hierarchy cross-platform implementation contract:** `../modules/accounting/features/ledger-setup-coa-hierarchy/ledger-setup-coa-hierarchy-review.md` sections 4, 5, 6, 7, 9
- **Accounting Chart of Accounts and Hierarchy API implementation contract:** `../modules/accounting/features/ledger-setup-coa-hierarchy/ledger-setup-coa-hierarchy-api.md` sections 8, 9, 10
- **Accounting Chart of Accounts and Hierarchy Next.js implementation contract:** `../modules/accounting/features/ledger-setup-coa-hierarchy/ledger-setup-coa-hierarchy-web.md` sections 8, 10, 13
- **Accounting Chart of Accounts and Hierarchy Expo implementation contract:** `../modules/accounting/features/ledger-setup-coa-hierarchy/ledger-setup-coa-hierarchy-mobile.md` sections 2, 11, 12, 15

## Source fingerprints

| Book | Section | SHA-256 |
| --- | ---: | --- |
| ledger-setup-coa-hierarchy-master | 4 | `05bac41db3281ad4c5ea3cf2ed7c68406adc8f5e052c6b1ff6d9e8052968c7a3` |
| ledger-setup-coa-hierarchy-master | 5 | `46a9cf2351bc58bc256e1131ab73708d3d94a4cce30588fecc85e55fa58d036d` |
| ledger-setup-coa-hierarchy-master | 6 | `0e136b9be1db2000aff3498e1a96a0c01f114154be63ef9488d31f6c2f63a81e` |
| ledger-setup-coa-hierarchy-master | 7 | `f123283ecb53d7712400e14ab1399cd2260fb05e6a5de09ac74b41938cbc5395` |
| ledger-setup-coa-hierarchy-master | 9 | `18d3ec5849cc352024286af9cdf57d35681fe9873a7d9e6495d5afc11cf10506` |
| ledger-setup-coa-hierarchy-api | 8 | `8dcb5ea99081e32bbd4095112efce6a07842e0058acdc680cf894f4f04a91f47` |
| ledger-setup-coa-hierarchy-api | 9 | `c8041457f1c06b0cd3ee0961ffa2e68f5affd8510f8853c775e43df1925fad8e` |
| ledger-setup-coa-hierarchy-api | 10 | `02d2500a6f0cb0635667a1c5b3b0e670591f6fe5ec57f20d05533ca9ad0af9de` |
| ledger-setup-coa-hierarchy-web | 8 | `d1847f446370d2d37dde9fec6fb57fd8731f7c700e413476fdc3965d94a75dca` |
| ledger-setup-coa-hierarchy-web | 10 | `33bb55239f23ddff10f381100cd21f83fa52864583d7496824b4cc9233aa02e2` |
| ledger-setup-coa-hierarchy-web | 13 | `e40c96af424adae1c265767552d238004c62cd1bd41281d1d208bb822375e92a` |
| ledger-setup-coa-hierarchy-mobile | 2 | `e704cee54711ee5ecb9556324f3a2a490e0ff1a61c9e5bb15c51e1768cc78491` |
| ledger-setup-coa-hierarchy-mobile | 11 | `d817d78bbc17999fdc80a7243a3f3e184d0885a4fd6dc15e42258a7ce6e9c9e1` |
| ledger-setup-coa-hierarchy-mobile | 12 | `dc50a9ab0032d4816fa63a289f7bcefef05a63fc7f1a09b1c14527959ae7fb36` |
| ledger-setup-coa-hierarchy-mobile | 15 | `fd777f1160cb0a2076ea34e551efeb53102377cff6225cf39f19dc9037f4fe3f` |

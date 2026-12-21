# Mobile Notes Index

Development-stage experimental data boundary: [PROD-037](PRODUCTION_NOTES.md#prod-037--development-stage-experimental-data-boundary).


Chart of accounts contract inventory [FOLLOW-036](FOLLOW_UPS.md).

Accounting review [RISK-022 and RISK-024](KNOWN_RISKS.md) and [DEC-036](DECISION_BACKLOG.md).

Native permission catalog parity: FOLLOW-034 in [FOLLOW_UPS.md](FOLLOW_UPS.md).

Independent Super Admin system-session rollout: PROD-034 in [PRODUCTION_NOTES.md](PRODUCTION_NOTES.md).

Super Admin mobile parity and its one web-only exception (Global Crystal template manager): `web-angular-migration` D48 and [MOBILE_SUPER_ADMIN_PARITY_2026-11-12.md](../business/web-angular-migration/MOBILE_SUPER_ADMIN_PARITY_2026-11-12.md).

Super Admin mobile parity and its one web-only exception (Global Crystal template manager): `web-angular-migration` D48 and [MOBILE_SUPER_ADMIN_PARITY_2026-11-12.md](../business/web-angular-migration/MOBILE_SUPER_ADMIN_PARITY_2026-11-12.md).

This is the Mobile-focused index into the central note registries.

Do not duplicate full note details here. Add the canonical note to one of:
- `PRODUCTION_NOTES.md`
- `DEFERRED_ITEMS.md`
- `KNOWN_RISKS.md`
- `FOLLOW_UPS.md`
- `DECISION_BACKLOG.md`

Then reference its stable ID here.

## Active Mobile notes

| Note ID | Type | Area | Summary | Canonical registry |
| --- | --- | --- | --- | --- |
| RISK-018 | Risk | Authentication contract/source drift | Shared refresh/logout/provider assumptions require API reconciliation and native bearer regression evidence. | `KNOWN_RISKS.md` |
| FOLLOW-010 | Follow-up | SQLCipher bootstrap | Verified: requester confirms the app opens after Reload with the per-connection key correction. Broader offline business-write acceptance remains PROD-026. | `FOLLOW_UPS.md` |
| PROD-009 | Production | EAS release | Real signed and installed release artifacts remain required. | `PRODUCTION_NOTES.md` |
| PROD-010 | Production | Hosted E2E | Authenticated device journeys require a deployed API and release-like build. | `PRODUCTION_NOTES.md` |
| PROD-011 | Production | API drift | Hosted Swagger/API drift evidence is required after API contract changes. | `PRODUCTION_NOTES.md` |
| PROD-012 | Production | Deep links | Final App/Universal Link associations require host/signing/device evidence. | `PRODUCTION_NOTES.md` |
| PROD-013 | Production | Observability | Observe/source-map processing needs a real EAS artifact. | `PRODUCTION_NOTES.md` |
| PROD-014 | Production | Accessibility/RTL | Physical phone/tablet UX matrix remains a release gate. | `PRODUCTION_NOTES.md` |
| PROD-015 | Production | Performance | Installed-release performance budgets remain unmeasured. | `PRODUCTION_NOTES.md` |
| PROD-020 | Production | Managed Crystal publication | Managed mobile report flows require a published compatible report version and `Run` ACL. | `PRODUCTION_NOTES.md` |
| DEF-011 | Deferred | Attendance | Mobile attendance-device workflow waits for provider/device and hosted API contracts. | `DEFERRED_ITEMS.md` |
| DEF-012 | Deferred | Push notifications | Native push waits for device registration and privacy contracts. | `DEFERRED_ITEMS.md` |
| DEF-013 | Deferred | Approvals | Cross-module approvals inbox waits for shared workflow ownership/API. | `DEFERRED_ITEMS.md` |
| DEF-014 | Deferred | Barcode | Scanner integration waits for Required POS/Inventory device workflow. | `DEFERRED_ITEMS.md` |
| DEF-015 | Deferred | Printing | Printer integration waits for protocol/hardware decisions. | `DEFERRED_ITEMS.md` |
| DEF-016 | Deferred | Search | Global ERP search waits for cross-module search and authorization contracts. | `DEFERRED_ITEMS.md` |
| DEC-004 | Decision | Mobile product boundary | ESS-only versus full-admin scope must be decided before broad mobile expansion. | `DECISION_BACKLOG.md` |

## Mobile note checklist

Use `Surface = Mobile` or `Surface = Cross-platform` for items involving:
- Expo/React Native navigation and route manifests;
- offline-first policy;
- SQLite/local persistence;
- sync/conflict resolution;
- background refresh;
- deep links and notifications;
- mobile permissions/auth/session behavior;
- camera/file/device APIs;
- RTL/responsive/native accessibility;
- app lifecycle/resume;
- connectivity loss/retry;
- release signing/store/build requirements;
- device-only production smoke.

A business plan cannot become `Implementation Ready` while a blocking Required
Mobile decision is recorded only as an unresolved note.
`PROD-026` — Company permissions/localization native acceptance is explicitly scheduled for the product owner after automated implementation; see PRODUCTION_NOTES.md.
`FOLLOW-006` — Verified 2026-10-27: compiler memoization, offline screen test isolation and permission-catalog parity corrections restore the complete Mobile check (194 suites / 593 tests); Android export passes. Canonical closure evidence remains FOLLOW_UPS.md. Subsequent SDK compatibility is FOLLOW-008; dependency security and physical acceptance remain RISK-013 and PROD-026.

| Note ID | Type | Area | Summary | Canonical registry |
| --- | --- | --- | --- | --- |
| RISK-010 | Risk | Error Logs capture availability | Best-effort sink and authenticated runtime capture limits; see canonical note. | `KNOWN_RISKS.md` |
| FOLLOW-008 | Follow-up | SDK patch alignment | Verified SDK57 compatibility; canonical closure evidence. | `FOLLOW_UPS.md` |
| RISK-013 | Risk | Expo CLI dependency security | Remaining SDK57 transitive Zod advisory; dependency audit remains gated. | `KNOWN_RISKS.md` |
| RISK-014 | Risk | deepmerge dependency security | Upstream Low advisory and native bundle-boundary evidence. | `KNOWN_RISKS.md` |
| RISK-015 | Risk | Build/tooling Node trust baseline | Patched Mobile runtime verified; default workstation runtime still needs review. | `KNOWN_RISKS.md` |

`PROD-027` — Company account email provider/client acceptance; canonical ownership, trigger and production gate are in PRODUCTION_NOTES.md.

`DEC-024` — Company message logs scope; canonical decision in DECISION_BACKLOG.md. `RISK-011` — Observational capture availability/uncertain SMTP outcome; canonical risk in KNOWN_RISKS.md.

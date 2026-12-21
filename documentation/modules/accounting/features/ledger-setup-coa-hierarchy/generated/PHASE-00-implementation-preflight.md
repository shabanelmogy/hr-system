<!-- GENERATED FILE. DO NOT EDIT. Source: recipe-manifest.json + templates/PHASE-00-implementation-preflight.template.md -->

# Accounting Chart of Accounts and Hierarchy Phase 00 - Implementation Preflight

## Purpose

Translate an already approved plan/slice into an implementation execution packet.
This phase does **not** repeat product discovery or silently re-decide approved
business rules.

For new business capabilities or substantial rebuilds, the central plan under
`documentation/plans/` is the authority for product intent, scope, ownership,
business rules, and approved decisions. This phase verifies that the current
repository still matches the evidence used by that plan and maps the authorized
slice onto concrete runtime surfaces.

## Required outputs

1. Record the canonical Plan ID, plan path, authorized slice/phase, and current gate
   status.
2. Confirm the requested implementation is inside the authorized slice.
3. Confirm the plan's Feature Decomposition Gate binds this Feature ID to one
   coherent execution unit. When the slice is `Decompose`, read and verify the
   child Screen/Workflow Contract and reuse audit created from
   `documentation/plans/FEATURE_DECOMPOSITION_TEMPLATE.md`.
4. Inspect the current owning runtime capability and verify there has been no
   material drift since planning.
5. Complete the Existing-System Relationship Review and shared-reuse inventory.
6. Map each feature-unit requirement to Domain/Application/Infrastructure/Presentation,
   Web, Mobile, tests, migrations, integrations, and documentation as applicable.
7. Import approved business decisions from the plan into the implementation request;
   do not create a competing rule set.
8. Record any implementation-only detail that the plan intentionally left to the
   execution workflow.
9. Define the exact verification commands/evidence required before Phase 06 can
   return `Verified`.

## Drift rule

If current source contradicts a material planning assumption or implementation
discovers a new business decision that changes persisted meaning, lifecycle,
ownership, scope, security, or a Required customer journey:

1. stop the affected implementation work;
2. update/reopen the relevant central plan gate;
3. resolve the decision in the canonical plan/decision log;
4. resume only after the affected slice is authorized again.

Do not resolve material product ambiguity inside a handler, migration, UI component,
or feature-local document.

## Preflight checklist

- [ ] Canonical Plan ID/path and authorized slice are recorded, or this is explicitly
      classified as a small change inside an already approved capability.
- [ ] Current plan gate authorizes this implementation scope.
- [ ] Feature Decomposition Gate contains this exact Feature ID for the authorized
      slice; `Decompose` slices have at least two distinct child Feature IDs.
- [ ] For a decomposed slice, this child has a complete Screen/Workflow Contract:
      closest reference, exact reusable components, workspace/screens/journeys,
      typed transport/server criteria, states, permissions/read-only, concurrency,
      i18n/RTL/accessibility/responsive behavior, tests, and child exit gate.
- [ ] Current runtime was inspected for drift since planning.
- [ ] Owning module/capability and relationship classification are confirmed.
- [ ] No parallel/legacy/workaround owner is being introduced.
- [ ] Shared BuildingBlocks, module-local abstractions, Web shared components, and
      Mobile shared components were inventoried before adding new ones.
- [ ] Plan requirements are mapped to concrete implementation surfaces.
- [ ] Approved plan decisions are referenced rather than duplicated/re-decided.
- [ ] Any new material business decision was routed back to the plan before coding.
- [ ] API/Web/Mobile Required/Deferred/Excluded decisions match the authorized slice.
- [ ] Migration/data compatibility impact is known.
- [ ] Verification evidence required for Phase 06 is explicit.
- [ ] Customer Education Pack is classified `Required` or `N/A — reason`; a
      customer-visible slice must be `Required`.

## Approved references

- **Accounting Chart of Accounts and Hierarchy cross-platform implementation contract:** `../modules/accounting/features/ledger-setup-coa-hierarchy/ledger-setup-coa-hierarchy-review.md` sections 1, 2, 5, 8, 9
- **Accounting Chart of Accounts and Hierarchy API implementation contract:** `../modules/accounting/features/ledger-setup-coa-hierarchy/ledger-setup-coa-hierarchy-api.md` sections 1, 10, 11
- **Accounting Chart of Accounts and Hierarchy Next.js implementation contract:** `../modules/accounting/features/ledger-setup-coa-hierarchy/ledger-setup-coa-hierarchy-web.md` sections 1, 2, 12, 13
- **Accounting Chart of Accounts and Hierarchy Expo implementation contract:** `../modules/accounting/features/ledger-setup-coa-hierarchy/ledger-setup-coa-hierarchy-mobile.md` sections 1, 14, 15

## Source fingerprints

| Book | Section | SHA-256 |
| --- | ---: | --- |
| ledger-setup-coa-hierarchy-master | 1 | `75c151d2cf78c587598453848827d78acb407d1656f9c82bf0c4ac6505750aee` |
| ledger-setup-coa-hierarchy-master | 2 | `50baa75ceea6d5203d4d6cd35a3c2f55d2d0e9810fe0edad21cb8f9ea9f01965` |
| ledger-setup-coa-hierarchy-master | 5 | `46a9cf2351bc58bc256e1131ab73708d3d94a4cce30588fecc85e55fa58d036d` |
| ledger-setup-coa-hierarchy-master | 8 | `cfe4488adb1d885caf5e88bd88918af449cf386dc42193605aaec5a028f2cdc7` |
| ledger-setup-coa-hierarchy-master | 9 | `18d3ec5849cc352024286af9cdf57d35681fe9873a7d9e6495d5afc11cf10506` |
| ledger-setup-coa-hierarchy-api | 1 | `e2c839e0c968b6e7aa5cba8ed03dde1391d48c46c58e89f1c2110a9798469a82` |
| ledger-setup-coa-hierarchy-api | 10 | `02d2500a6f0cb0635667a1c5b3b0e670591f6fe5ec57f20d05533ca9ad0af9de` |
| ledger-setup-coa-hierarchy-api | 11 | `631e2da2c8bca765bb10dfa7359738236269faa4e59bb91d8987f6f5a8d0a300` |
| ledger-setup-coa-hierarchy-web | 1 | `5d964949b09c2af9b8d2c5469021dcfe3bb22b7dc385ba8a4c15c6985c6e77da` |
| ledger-setup-coa-hierarchy-web | 2 | `96c38a147cf9fa1df3f8d107a289a2715a59534406d04ab6208cfeeae228d140` |
| ledger-setup-coa-hierarchy-web | 12 | `c1d6dd5013924c2f67afeb404ed8060c65cee180dee0ef8059c7afcc34d1807c` |
| ledger-setup-coa-hierarchy-web | 13 | `e40c96af424adae1c265767552d238004c62cd1bd41281d1d208bb822375e92a` |
| ledger-setup-coa-hierarchy-mobile | 1 | `5890552a59d84ea6f87d75c5881c5360295978c93b6cfe4bbda0ff3e32da0160` |
| ledger-setup-coa-hierarchy-mobile | 14 | `03a3e56507c6d5ffe6abf6c7b1b24ddc2829141e33695fe8d438b0165a9527c7` |
| ledger-setup-coa-hierarchy-mobile | 15 | `fd777f1160cb0a2076ea34e551efeb53102377cff6225cf39f19dc9037f4fe3f` |

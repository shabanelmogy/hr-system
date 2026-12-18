# Platform branch ownership — Research Notes

- ADR-001/ADR-005: one owner per fact; cross-module access only through Contracts or durable messaging; no cross-module EF navigations. A Branch referenced by five modules belongs in Platform, next to Company.
- ADR-006: trusted context is authoritative for scope. The branch scope is a third dimension resolved from trusted server state, not from client input.
- PERMISSION_MODEL.md: exact `Resource:Action` permissions, independent Create/Edit/Archive/Restore, bilingual names, no visibility inferred from role names, direct company grants as a revisioned aggregate. `UserBranchAccess` reuses that aggregate shape.
- DEF-018 already anticipated `UserBranchAccess` and a branch target authorization. Its note that the token does not need branch identity is kept: the scope is looked up server-side and cached with invalidation on change.
- Pre-production data state (DEC-ZE-11) removes migration choreography from G4; the risk to manage is code coupling inside HR, not data.

# ADR-009: Branch Is a Platform Master and Branch Access Is a Server-Resolved Scope

**Status:** Accepted
**Date:** 2026-11-12

## Context

Branch was modeled inside HR Organizational Structure. Accounting, PointOfSale,
Inventory and the planned EInvoicing module all need branches, and EInvoicing
registers tax issuing units per branch. Keeping the master in HR would make every
module depend on HR for a non-HR fact. Separately, the product needs users whose
permissions apply only to their own branches (Branch Manager), which DEF-018 had
deferred until a branch-restricted workflow existed.

## Decision

Branch is owned by Platform, next to Tenant and Company, in `platform.Branches`.
Other modules hold a scalar `BranchId` and use the Platform `IBranchDirectory`
contract; there are no cross-module EF navigations. HR keeps HR facts about
branches, such as the branch-manager employee designation, in its own tables.
CostCenter remains in HR.

Branch-restricted access is a third scope dimension after tenant and company.
Platform owns a per-user, per-company `UserBranchAccess` (AllBranches or a set of
branches). The current branch scope is resolved server-side from trusted state and
cached with invalidation; it is not carried in the access token and never taken
from client input. Branch-scoped resources apply it on reads, writes, jobs,
exports and realtime. Roles remain permission sets: a Branch Manager role grants
actions, and `UserBranchAccess` limits where they apply.

## Consequences

- Supersedes the HR ownership statements in accounting-core-gl (E-031, DRIFT-005),
  accounting-ledger-setup (F-04) and education-module (E-006).
- HR organizational-structure management no longer manages branches.
- New branch-scoped resources declare it explicitly and get a shared filter and
  write guard; existing HR resources adopt it one at a time.
- Because no production data exists, the move drops and recreates tables without a
  data migration; this shortcut is not available after the first customer data.

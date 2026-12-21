# Accounting Core GL — Master Build Plan

> **Grill-Me business review completed — 2026-12-19 (`D-035..D-044`).**
> Decisions `DEC-029`, `DEC-030`, and `DEC-031` are resolved; `DEC-007`,
> `DEC-032`, `DEC-033`, and `DEC-034` are deferred for Core GL screens because
> external ETA/ZATCA submission is handled by the requester's separate platforms
> and will connect later via `External Posting API` + optional `TaxMetadata`
> (`D-035`). Web target is `web-angular` (`web-next/` is read-only reference);
> vertical delivery covers `API → web-angular → mobile-react` (`D-044`).
> Formal G0–G4 re-scoring is required after the D-045..D-054 contract reconciliation and before the next runtime feature step.
> See [`DECISIONS.md`](DECISIONS.md) (`D-035..D-044`).

## 0. Plan metadata

| Field | Value |
| --- | --- |
| Plan ID | accounting-core-gl |
| Planning method version | 2.0 |
| Business capability | Accounting Core General Ledger |
| Owning module | Accounting |
| Status | Draft |
| Target milestone | Accounting Core V1 |
| Primary owner | Accounting Product + Accounting Engineering |
| Reference feature(s) | Existing Accounting Fiscal Years + current Web/Mobile shared component systems |
| Related plans | `accounting-delivery`, future AP/AR/Tax/Treasury/Assets plans; this master owns classification and core statements |
| Last reviewed | 2026-09-25 |
| Review reopened | 2026-11-04 — business comparison and simplification; no runtime authorization |

### Planning evidence

- Discovery: [`DISCOVERY.md`](DISCOVERY.md)
- Current-system evidence: [`EVIDENCE.md`](EVIDENCE.md)
- Approved pre-plan specification: [`SPEC_SUMMARY.md`](SPEC_SUMMARY.md)
- Decision log: [`DECISIONS.md`](DECISIONS.md)
- Research notes: [`RESEARCH.md`](RESEARCH.md)
- Fiscal localization research: [`FISCAL_LOCALIZATION_REVIEW.md`](FISCAL_LOCALIZATION_REVIEW.md)
- Slice 1 execution decomposition: [`SLICE-01-LEDGER-SETUP-EXECUTION.md`](SLICE-01-LEDGER-SETUP-EXECUTION.md)

Current behavior is proved only by `EVIDENCE.md`. This plan defines target behavior.

## 1. Executive outcome

### Business problem

ERPSYSTEM has an Accounting module foundation and Fiscal Years slice, but it does
not yet have one canonical GL backbone that future financial sources can trust for
account selection, approval, posting, immutability, reconciliation and period
control. Building AP/AR, tax, treasury or assets before this backbone would invite
duplicated posting rules and inconsistent ledger truth.

### Desired outcome

An authorized finance team can configure the core ledger structure, create a manual
journal, validate and submit it, approve/reject it, post it exactly once, inspect the
immutable GL/Trial Balance effect, reverse/correct/void by linked effects, and later
run an additive Month Closing process that controls independent period posting.

Future Accounting capabilities must reuse the same posting contract.

### Success measures

| Measure | Current | Target | Evidence |
| --- | --- | --- | --- |
| Canonical posting path | Not implemented | One Accounting-owned posting engine | Architecture + handler/integration tests |
| Balanced posting | No GL posting engine | Every posted journal balances per company/book | Domain + SQL tests |
| Duplicate posting | No GL posting engine | Same idempotency identity cannot create a second effect | Concurrency/idempotency tests |
| Posted-history mutation | No GL posting engine | Posted journal lines cannot be edited/deleted | Domain/API tests |
| Period enforcement | Fiscal Years exist; independent period close API not proven | Posting consumes current year/period authority first; additive Month Close later blocks ineligible periods | Posting/Fiscal Year + Month Close integration tests |
| Reconciliation | No GL/TB | Trial Balance reconciles to posted lines | Integration/query tests |
| Client coverage | Fiscal Years only | Required Core GL journeys on Web and Mobile | Client tests + E2E/manual evidence |
| Performance | Representative target not measured | Measured budgets before production approval | RISK-007 closure evidence |

## 2. Scope

### Required now

- Accounting setup required by Core GL.
- Chart of Accounts hierarchy/lifecycle.
- Dimensions and account/dimension constraints.
- One primary posting book per company in Core GL V1; schema/contract remains book-aware.
- Journals and numbering.
- One functional currency per company; multi-currency transactions with historical rate series and applied-rate snapshot.
- Optional reporting currency preference translated at report time; no duplicated reporting amount per journal line in V1.
- Account Determination / simple Link Accounts / advanced Posting Profiles.
- Manual Journal Entry lifecycle.
- Posting preview/validation.
- Shared Application document approval with ordered levels, multiple users or roles and an independent completion rule per level, and server-side separation of duties (D-052).
- Atomic/idempotent posting.
- Reverse/correct/void linked effects.
- General Ledger and Trial Balance.
- Drill-through to journal/source.
- Fiscal Year/year-generated period guard using current slice.
- Additive Month Closing/per-period lifecycle after the posting backbone is operational.
- Audit/history, tenant/company isolation, RowVersion/concurrency.
- Web and Mobile client journeys.

### Deferred

| Capability | Reason | Owner | Reopen trigger |
| --- | --- | --- | --- |
| AP/AR and Accounting Party Profile | Separate source lifecycle; prove GL first | Accounting | Core GL exit gate passes |
| Tax/e-invoicing beyond the isolated GL foundation | D-035 keeps ETA/ZATCA submission outside Core GL. D-032 remains a later product-release integration gate. | Accounting + Compliance | External tax-platform integration slice under D-047 |
| Treasury/banks/payment proposals | Separate settlement lifecycle | Accounting | Treasury plan approved |
| Expenses/advances/checks | Separate documents/subledgers | Accounting | Owning plan approved |
| Fixed assets | Separate asset/depreciation lifecycle | Accounting | Asset plan approved |
| Accruals/deferrals/financing | Schedule-owned recognition logic | Accounting | Owning plan approved |
| Formal statements and Builder | Scheduled in Slice 5 of this master after GL/TB | Accounting + Reporting | Slice 3 GL/TB verified and reporting policy approved |
| Budgeting/cash forecast | Planning truth separate from actual ledger | Accounting | Budget plan approved |
| Year-end close package | Depends on broader accounting scope | Accounting | Close plan approved |
| Additional IFRS/Tax/Management adjustment books | Core GL V1 proves one primary book first | Accounting | Parallel/adjustment book requirement approved |
| Branch-balanced/intercompany auto-balancing | No V1 business requirement; branch is analysis/scope only | Accounting | Interbranch/intercompany plan approved |
| Payment-provider state/webhooks | Payments bounded-context responsibility | Payments | Payments contract approved |

### Integrated classification and financial statement scope

Dynamic account classification and financial statement design are part of this
single Core GL plan. They are sequenced after the posting backbone so presentation
configuration cannot become a second source of financial truth.

| Stage | Capability | Dependency | Exit gate |
| --- | --- | --- | --- |
| 5A | Dynamic AccountType catalog with fixed `NatureCode` | COA compatibility model | Company-scoped catalog, permissions, migration and compatibility tests |
| 5B | Saved Balance Sheet and Profit and Loss templates with immutable published versions | Slice 3 GL/TB and 5A | Versioned templates, recursive nodes, clone/draft/validate/publish tests |
| 5C | Financial Statement Builder | 5B | Web authoring workflow for add, move, reorder, preview and publish |
| 5D | Account-to-statement mapping review and backfill | 5B + active Accounts | One mapping per account per version, review queue, no silent historical change |
| 5E | Dynamic Excel catalog lists | 5A + 5D | Hidden bilingual lists, stable-code resolution and row diagnostics |
| 5F | Balance Sheet and Profit and Loss report engine | 5D + posted GL/TB | Statement totals reconcile to Trial Balance and identify template version |
| 5G | Cash Flow, IFRS and jurisdiction extensions | 5F + approved policy | Separate approved policy and reconciliation evidence |

The formal-statement child contract is registered at
[`decomposition/account-type-catalog.md`](decomposition/account-type-catalog.md).
It is queued behind the active Core GL roadmap and does not authorize a separate
plan or separate Account owner.

### Excluded

| Capability | Reason |
| --- | --- |
| Offline financial posting | Server-authoritative period/concurrency/idempotency required |
| Inventory quantity/cost ledger | Inventory ownership |
| Sales/POS/Procurement workflow truth | Owning modules publish approved facts later |
| Payroll truth | Separate HR/Payroll ownership |
| Complex consolidation/elimination | Dedicated future scope |
| Specialized leases/derivatives | Dedicated future scope |

## 3. Ownership and existing-system relationship

Accounting is the single owner of financial ledger truth: accounts, books, journals,
posting configuration, posted effects, GL and Trial Balance.

This master plan includes dynamic AccountType classification and financial
statement configuration as its later reporting phase. The classification work does
not create a second Account owner. Core GL owns the Account aggregate, posting
invariants, journal truth, GL and Trial Balance. The AccountType catalog and
presentation taxonomy remain Accounting-owned capabilities inside this plan. The
migration preserves a compatibility read path until the COA child contract and its
client consumers are migrated.

| Existing concept/system | Relationship | Source of truth | Reuse/change/remove | Evidence |
| --- | --- | --- | --- | --- |
| Tenant/company/user/session | Scope/actor input | Platform | Reuse only | E-010 |
| Branch | Optional authorization/analysis context | HR | Reuse ID/Contract only when a real HR Contract exists | E-010 |
| Fiscal Years/Periods | Current year lifecycle/year-generated period authority | Accounting | Reuse only in Slice 1; additive Month Close explicitly later | E-005/E-018 |
| Contacts Party | Not Required for manual GL | Contacts | Preserve projection boundary | E-003/E-010 |
| Accounting DbContext/schema | Persistence boundary | Accounting | Extend current `acc` context | E-002 |
| Inbox/Outbox | Async reliability boundary | Accounting | Reuse | E-003 |
| Web/Mobile shared UI | Client design system | owning clients | Reuse/extend first | E-006..E-009 |

### Cross-module dependencies

| From | To | Contract/mechanism | Why ownership is not duplicated |
| --- | --- | --- | --- |
| Accounting | Platform | current actor/tenant/company/branch abstractions | Platform remains scope/master owner |
| Accounting | Contacts | existing Party contracts/projection only when needed | Contacts remains Party master |
| Future source modules | Accounting | Accounting-owned posting request/event Contract | Sources publish facts; Accounting owns ledger effect |

## 4. Personas, roles, tenant/company scope

| Persona/role | Goals | Allowed scope | Critical restrictions |
| --- | --- | --- | --- |
| Policy administrator | Configure and activate document approval policies in Administration | Current company | Policy permissions alone grant no journal decision or posting authority |
| Accounting Administrator | COA/dimensions/books/journals/posting profiles | Tenant + company | No bypass of posting invariants |
| Accountant | Create/edit/submit drafts | Company | Approval/posting requires separate authority |
| Approver | Approve, reject or return the current level | Company | Direct assignment or current role membership plus action permission and DEC-010 |
| Poster/Controller | Post/reverse/correct | Company | No edit of posted history |
| Finance Manager | GL/TB and period readiness | Company/permitted books | Reopen/override audited |
| Auditor | Read journal/ledger/audit evidence | Authorized company | Read-only |

Every server operation re-evaluates current tenant/company and permission state.

## 5. Domain model

| Concept | Type | Owner | Identifier/business key | Notes |
| --- | --- | --- | --- | --- |
| Account | Aggregate | Accounting | stable ID + company-scoped editable numeric code | Flexible parent/child tree (`ParentAccountId` + `AccountType` + `AllowPosting`, with no separate hierarchy-level master); code proposal is parent-derived and never the hierarchy authority; onboarding templates EG/SA/blank plus Web Excel import; archive after use |
| DimensionDefinition | Aggregate | Accounting | company + code | Built-in `Branch` (`Platform`) & `CostCenter` (`Accounting`) plus custom dimensions (`D-039`); parent/type inheritance with per-account overrides |
| DimensionValue | Entity/reference | Accounting | definition + code/reference | Accounting-owned value or typed reference to owning module (`Branch`/`CostCenter`) |
| AnalyticDistribution | Child value/entity | Accounting | journal line + dimension + target | Percentage-based split summing to 100% per used dimension on journal lines from V1 (`D-039`) |
| Currency | Aggregate/reference | Accounting | company + ISO code | Accounting-owned (`D-020`); identity/metadata only, not a single mutable FX truth |
| AccountingCompanySettings | Company singleton | Accounting | tenant + company | Unified settings (`D-040`): `FunctionalCurrencyId`, `PrimaryBookId`, default accounts (FX gain/loss, retained earnings, rounding), posting & `StrictImmutableMode` (`D-042`), `RowVersion` |
| Book | Aggregate | Accounting | company + code | Visible `Books` screen in V1 with one auto-created primary book (`D-040`); additional adjustment books Deferred |
| Journal | Aggregate | Accounting | company/book + code | Seeded standard starter journals (`General`, `Sales`, `Purchases`, `Cash`, `Bank`, `FX Diff`) with numbering prefixes, default account and setup defaults (`D-040`, `D-050`). Approval resolves through D-052 |
| ExchangeRateType | Aggregate/config | Accounting | scope + code | Optional advanced tab; `Spot` is default automatically (`D-040`) |
| ExchangeRate | Aggregate | Accounting | rate type + pair + effective/version | Direct historical/versioned rate series (`Spot` default per `D-040`) |
| AccountMapping | Aggregate/config | Accounting | company/book/purpose/reference/effective range | Fast `Link Accounts` tab inside unified `Account Determination` (`D-041`), seeded by onboarding template |
| PostingProfile | Aggregate | Accounting | purpose/context + effective range/version | Optional conditional rules + preview tab inside unified `Account Determination` (`D-041`) |
| DocumentApprovalPolicy | Versioned configuration | Platform | tenant + company + DocumentType + policy ID + version | Active policy for a registered document type, initially `JournalEntry` |
| ApprovalLevel | Policy child | Platform | policy version + sequence | Ordered assignments with `CompletionRule` and `MinimumCount` only for the minimum rule |
| ApprovalAssignment | Level child | Platform | level + target type + target ID | Each target is a `User` or a `Role` from Platform |
| Approval review | Submission evidence | Document owner | document + review version | Frozen policy, current level and decisions linked to the reviewed content |
| JournalEntry | Aggregate | Accounting | company + ID + final journal number | Owns workflow/posting/hybrid-void state, optional `Auto-Reverse` date & optional `TaxMetadata` hook (`D-035`, `D-042`) |
| JournalLine | Child entity | Accounting | entry + sequence | Sole financial line truth; line-level FX + analytic percentage distribution (`D-039`, `D-042`) |
| PostingReceipt | Idempotency/trace | Accounting | operation + key | Prevents duplicate effect |
| PeriodCloseRun | Aggregate/audit | Accounting | period + run number | New additive Month Closing evidence; Slice 3 |
| FiscalYear/FiscalPeriod | Existing aggregate | Accounting | current IDs | Reused |

### Invariants

1. Posted journal balances within the same company and posting book.
2. Only accounts with `AllowPosting=true`, on a company level whose policy permits posting, and with no children receive journal posting.
3. Required dimensions are present and allowed.
4. Posting resolves exactly one eligible Fiscal Period.
5. Current year/period eligibility blocks invalid posting; after additive Month Close exists, SoftClosed/Closed/Locked policy is enforced before state change.
6. Posted journal lines are immutable and never hard-deleted.
7. Reverse/correct/posted-void create new linked journal effects; the original is unchanged.
8. Same posting identity + same payload recognizes existing result; same identity +
   changed payload conflicts.
9. Posting profile resolution has exactly one deterministic effective winner.
10. Applied rate/rule/version metadata is sufficient to reproduce the posting; reporting-currency translation is not stored per line in V1.
11. Tenant/company authority never comes from untrusted client payload.
12. Journal transition + immutable posted-line state + receipt + mandatory audit commit atomically.
13. A Bank maps to GL through its concrete BankAccount, never one AccountId on the Bank master itself.
14. Contact account determination uses PartyRole + ContactGroup + Purpose, with optional specific-party override; Contacts remains master owner.
15. Source modules never send GL AccountIds; they send typed accounting purposes/components, debit/credit effects and accounting context.

## 6. Lifecycle / state machine

### Journal Entry

Workflow state and posting state are separate. `Posted` means the same persisted
`JournalLine` rows became immutable accounting truth; posting does not copy them to a
second ledger table.

| Current state | Action | Next state | Actor | Preconditions | Side effects |
| --- | --- | --- | --- | --- | --- |
| Draft | Edit | Draft | Accountant | Current RowVersion | Audit update |
| Draft | Submit | Submitted | Accountant | Balanced preview and one applicable policy requiring review | Freeze review and policy versions, open first level |
| Draft | Submit with explicit `None` policy | Approved | Accountant | Same validation, policy explicitly waives review | Record waiver and version without attributing human approval |
| Submitted | Return for revision | Draft | Approver | Policy authority | Reason + history retained |
| Submitted | Reject | Rejected | Approver | Policy authority | Reason + audit |
| Submitted | Record partial approval | Submitted | Eligible approver | Current level still needs votes after this approval | Save one distinct vote, keep the same level open |
| Submitted | Complete non-final level | Submitted | Eligible approver | This vote satisfies the current rule | Close this level and open only the next one |
| Submitted | Complete final level | Approved | Eligible approver | This vote satisfies the final rule and all earlier levels are complete | Close the review without posting |
| Rejected | Revise | Draft | Accountant | Current RowVersion | History retained |
| Draft/Submitted/Approved/Rejected | Void | Voided | Authorized actor | Not posted | Reason + audit; no financial effect |
| Approved | Post | Posted | Poster | Eligible period + valid profiles + idempotency | Atomic ledger + receipt + audit |
| Posted | Reverse | Posted | Controller | Valid reversal period/reason | Linked reversal effect |
| Posted | Correct | Posted | Controller | Valid correction policy | Linked reversal + corrected effect |
| Posted | Void (Hard Void — Option B, `D-042`) | Voided | Authorized controller (`JournalEntries:VoidPosted`) | Manual source ONLY + `Open` period + `StrictImmutableMode = false` + mandatory reason | Persisted as `Status = Voided` in audit/register; excluded from active GL/Trial Balance balances; immutable audit log |
| Posted | Void (Strict/Closed/External, `D-042`) | Posted + void marker | Authorized controller | Period not `Open`, OR `StrictImmutableMode = true`, OR non-manual source | Exact linked reversal entry in eligible open period + void audit; original remains posted history |

Posted history is never deleted; cross-period accruals (`Auto-Reverse`), closed periods, external sources, and `StrictImmutableMode = true` companies always use linked `Reverse`/`Correct` entries (`D-042`).

### Application document approval

**Screen placement (D-053).** On Angular and Mobile, open **Administration →
Document Approval Policies** alongside Users and Roles for the current company.
The proposed route is `/administration/document-approval-policies`. Use
`DocumentApprovalPolicies:View` for navigation, direct entry and list access.
Check Create, Edit and Activate separately. Keep configuration out of global
Super Admin, Journal Definitions and individual transaction forms.

The Journal Entry screen shows the current level, progress and decision history.
Eligible users approve, reject or return the entry there without requiring
policy administration access. Configuring a policy grants no approval rights.


**Requested behavior (D-052).** Select the document type, add levels in order
and assign a separate list of users or roles to each level. Each level accepts
multiple users or multiple roles. Assignments on one level confer no authority
on another. Choose one completion rule independently for each level.

| Completion rule | Required approvals | Example within one `JournalEntry` policy |
| --- | --- | --- |
| `AnyOne` (default) | One eligible person assigned directly or through any assigned role | Level 1 closes when either Mona or Karim approves. |
| `MinimumCount` | A specified number of distinct eligible people | Level 2 requires two of five reviewers. One vote leaves it open. |
| `All` | Every distinct eligible person in the level | Level 3 requires both eligible finance managers. Only then is the journal approved. |

The server accepts a positive integer minimum only for `MinimumCount`. Clear the
minimum when switching modes. Reject a missing, fractional, zero or unreachable
minimum. A level with no eligible users cannot complete automatically.

**Proposed Slice 2 rules.** Platform's Application layer creates, versions and activates policies.
Each assignment has exactly one target (`UserId` or `RoleId`). Reject empty
required levels, duplicate targets within a level and out-of-scope references.
Treat `None`, `Single` and `MultiLevel` as descriptions of zero, one or several
levels. Only an explicit no-review policy waives review. Missing, inactive or
ambiguous policies block submission. The setup enum alone cannot waive review.

On Submit, freeze the policy ID, version, ordered levels, assignments, rules
and thresholds against the document revision. Resolve assigned users and role
members through Platform, apply scope, permission and self-approval restrictions,
then deduplicate by user ID within each level. Snapshot the eligible users and
required count. Block submission if any level cannot meet its rule. For `All`,
a role with three eligible members contributes all three people, counting any
overlap with other assignments only once.

At decision time, check the expected revision and level, the frozen eligible
list, current scope, action permission and direct assignment or current role
membership. Revoked access cannot authorize a new vote. If a threshold becomes
unreachable, flag the blocked review for authorized return and resubmission.
Never silently reduce the required count. Retain the actor, matched assignment,
level, decision, timestamp and reason in the audit history.

Count each user once per review and level. Save votes and the state transition
atomically. Concurrent distinct votes can satisfy a threshold, but only one
transition may occur. A late vote cannot carry into the next level. Return,
rejection or pre-post void ends the review. Resubmission starts with zero votes
and preserves prior evidence. Posting requires approval of the current revision.

**Approved ownership (D-053, [DEC-035](../../notes/DECISION_BACKLOG.md)).**
Platform owns the reusable approval service, its public contract and versioned
policy storage. Each consuming module uses that contract and owns its document
lifecycle and decision history. Accounting records the journal review against
the submitted revision and enforces posting eligibility.

Self-approval defaults to `Blocked`, with optional `Allowed` or
`AllowedWithOverride`; override requires separate authority, reason and audit.
Approve and Post are separate permissions. Assignment to a level grants neither
permission by itself.

### Period control target

Current Fiscal Years/year-generated period state is consumed as-is by the initial
posting guard. Independent Month Closing is a new additive Slice 3 capability with
`Open`, `SoftClosed`, `Closed`, and `Locked` policy semantics, audited close/reopen
runs, configurable blocking/warning readiness checks, and separately authorized
late-post/reopen actions. It does not rebuild the existing Fiscal Years slice.

### Account

| Current state | Action | Next state | Preconditions |
| --- | --- | --- | --- |
| Active | Update | Active | No historical reinterpretation |
| Active | Archive | Archived | Historical references preserved |
| Archived | Restore | Active | Code/path/parent validity |

## 7. Business rules matrix

| Rule ID | Action/scenario | Preconditions | Rule/validation | Failure | Side effects |
| --- | --- | --- | --- | --- | --- |
| GL-001 | Post | Approved journal | Debits = credits per company/book | Validation/409 | None |
| GL-002 | Post line | Active account | Summary account cannot receive posting | Validation | None |
| GL-003 | Post | Accounting date | Resolve one eligible Fiscal Period | Period error | None |
| GL-004 | Post | Period status | Closed/locked/ineligible blocks | Conflict | None |
| GL-005 | Retry post | Existing receipt | Same key+payload returns existing; mismatch conflicts | 409 mismatch | No duplicate |
| GL-006 | Concurrent post | Same journal | One winner; stale writer fails | 409 | Single effect |
| GL-007 | Approve/post | Current content | Material edit invalidates prior approval | Transition conflict | Audit |
| GL-008 | Resolve account | Posting context | One effective highest-priority rule | Block with diagnostic | None |
| GL-009 | Reverse | Posted effect | Opposite linked effect; original unchanged | Validation/period error | New posting |
| GL-010 | Correct | Posted effect | Preserve original + reversal + corrected effect | Validation/period error | New postings |
| GL-011 | Dimensions | Account/context | Required/allowed combinations pass | Validation | None |
| GL-012 | Currency | Foreign transaction | Store transaction + functional values + rate metadata | Validation | Snapshot |
| GL-013 | Scope | Every operation | Trusted company owns all referenced financial data | 403/404 | Security audit where required |
| GL-014 | GL/TB | Report query | Posted-only default; drafts separately labelled | No silent draft inclusion | Deterministic result |
| GL-015 | Account archive | Used account | Preserve historical references | Hard delete rejected | Audit |
| GL-016 | Journal numbering | Number allocation | No duplicate/reuse under concurrency | Conflict/retry in transaction | Number evidence |
| GL-017 | Account hierarchy | Create/update account | Parent/child rules and `AllowPosting` account has no children | Validation | None |
| GL-018 | Manual control account posting | Manual journal | Allowed/Restricted/Blocked policy satisfied | Validation/403 | None |
| GL-019 | Account determination | Link/profile resolution | Most-specific applicable rule, then priority, has one winner | Missing/ambiguous diagnostic | None |
| GL-020 | Bank mapping | Resolve BANK purpose | Concrete BankAccount belongs to company and linked GL account currency policy is compatible | Validation | None |
| GL-021 | Contact mapping | Resolve party purpose | Specific party override → ContactGroup+Role+Purpose → role/company default | Missing/ambiguous diagnostic | None |
| GL-022 | Source posting contract | Future source request | Typed purpose/components + debit/credit/context; no GL AccountId accepted | Contract validation | None |
| GL-023 | Posted void | Posted journal | Exact reversal of original accounts/dimensions/currencies; original unchanged | Validation/period error | New linked journal + audit |
| GL-024 | Propose Account code | Current company | Suggest the next numeric child code from the selected parent, or the next root numeric code when no parent is selected, across active and archived reserved codes. The suggestion remains user-editable and is never hierarchy authority. | Duplicate create may conflict under concurrency | No reservation; refetch proposal after conflict |

## 8. Edge cases and validation

| Category | Decision |
| --- | --- |
| Duplicate/idempotency | Same key/same payload = same result; same key/different payload = conflict |
| Concurrency/RowVersion | Setup/draft edits use RowVersion; posting adds atomic/idempotent guard |
| Stale data | Refetch/revalidate stale account/profile/dimension/period; material edit invalidates approval |
| Partial failure | No partial ledger/receipt/journal-state commit |
| Invalid lifecycle | Server rejects with stable problem code |
| Missing/archived dependency | Blocks new post; historical reads remain |
| Tenant/company mismatch | Fail closed; never rewrite scope from payload |
| Permission changes | Re-evaluate at command execution |
| Date/time | Accounting date drives period; audit timestamps remain platform time |
| Currency/rounding | Historical/versioned rate series resolves the rate; applied rate + functional amount are snapshotted; reporting currency translates at report time |
| Large dataset | Server paging/aggregate queries only |
| Import duplicate/atomicity | Web Excel onboarding is Required. Mobile workbook upload is Deferred under D-049. The API import is atomic and returns row-level diagnostics before commit. |
| External outage | N/A for manual Core GL commit |
| Mobile offline/conflicts | Financial mutation online-only; reconcile after ambiguous response |
| Audit/history | All sensitive lifecycle actions audited |
| Sensitive data | No secret/full sensitive payload logging; export obeys same ACL |

## 9. Permissions and security

Target action separation follows
[`../../../guides/shared/PERMISSION_MODEL.md`](../../../guides/shared/PERMISSION_MODEL.md). Technical
claims remain stable English; the role editor owns matching Arabic and English
labels/descriptions.

| Permission family | Access mode | Exact actions controlled | Server enforcement |
| --- | --- | --- | --- |
| Accounts:* | Company | `View`, `Create`, `Edit`, `Archive`, `Restore` | Exact query/command controller policy |
| DimensionDefinitions:* | Company | `View`, `Create`, `Edit`, `Archive`, `Restore` | Exact query/command controller policy |
| DimensionValues:* | Company | `View`, `Create`, `Edit`, `Archive`, `Restore` | Exact query/command controller policy |
| AccountDimensionPolicies:* | Company | `View`, `Edit` | Exact query/command controller policy |
| Currencies:* | Company | `View`, `Create`, `Edit`, `Archive`, `Restore` | Exact query/command controller policy |
| AccountingSettings:* | Company | `View`, `Edit` | Exact query/command controller policy |
| Books:* | Company | `View`, `Create`, `Edit`, `Archive`, `Restore` | Exact query/command controller policy |
| JournalDefinitions:* | Company | `View`, `Create`, `Edit`, `Archive`, `Restore` | Exact query/command controller policy |
| ExchangeRateTypes:* | Company | `View`, `Create`, `Edit`, `Archive`, `Restore` | Exact query/command controller policy |
| ExchangeRates:* | Company | `View`, `Create`, `Edit` | Exact query/command controller policy |
| AccountMappings:* | Company | `View`, `Create`, `Edit` | Exact query/command controller policy |
| PostingProfiles:* | Company | `View`, `Create`, `Edit`, `Resolve` | Exact query/command controller policy |
| Journals:View | Company | Journal read | Query/controller |
| DocumentApprovalPolicies:* | Company | `View`, `Create`, `Edit`, `Activate` | Distinct action per operation, validate type, levels and assignments |
| Journals:Create | Company | Draft create | Command/controller |
| Journals:Edit | Company | Draft edit | Command/controller |
| Journals:Submit | Company | Submit | Resolve shared policy and freeze review |
| Journals:Approve | Company | Approve current level | Current assignment + DEC-010 |
| Journals:Reject | Company | Reject | Current assignment + DEC-010 + reason |
| Journals:ReturnForRevision | Company | Return for revision | Current assignment + DEC-010 + reason |
| Journals:Post | Company | Post | Command + DEC-010 |
| Journals:Reverse | Company | Reverse/correct | Command |
| Journals:Void | Company | Void pre/post posting under policy | Command + reason/audit |
| Periods:Close | Company | Month close/soft-close/close/lock | Slice 3 command |
| Periods:Reopen | Company | Exceptional reopen/late-post authority | Slice 3 command + reason/audit |
| Ledger:View | Company | GL/TB | Query/controller |

DEC-010 baseline is approved; document policy may tighten it but cannot bypass
server invariants or audit requirements.

## 10. Persistence and migration

| Store/entity | Schema/owner | Key constraints/indexes | Tenant/company filter | Delete/archive rule |
| --- | --- | --- | --- | --- |
| Accounts | `acc` | unique company+code; parent/type/level indexes | Required | Archive after use |
| DimensionDefinitions/Values | `acc` | unique company+code; typed value-source/reference indexes | Required | Archive |
| Currencies | `acc` | unique company+ISO code; Accounting-owned from the development baseline | Required | Archive when unused; canonical company Currency master |
| AccountingCompanySettings | `acc` | unique tenant+company singleton; FunctionalCurrencyId + PrimaryBookId; RowVersion | Required | Update only; no hard delete |
| Books | `acc` | unique company+code; exactly one primary in V1 | Required | Archive when safe |
| Journals | `acc` | unique company/book+code | Required | Archive |
| ExchangeRateTypes/Rates | `acc` | rate type + currency pair + effective/version uniqueness | Required | Version/end-date; used historical versions retained |
| AccountMappings | `acc` | company/book/purpose/reference/effective uniqueness | Required | Version/end-date |
| PostingProfiles | `acc` | purpose/context/effective/version/specificity/priority indexes | Required | Version/end-date |
| DocumentApprovalPolicies, levels and assignments | Platform (D-053) | Scoped version, unique sequence and unique target per level | Required | Retain referenced versions |
| Journal approval evidence | Accounting | Unique approval per entry + review + level + user, one completion per review level | Required | Preserve snapshots and immutable decision history |
| JournalEntries | `acc` | company+journal+number; workflow/posting/date; RowVersion | Required | Pre-post void/cancel only; never delete posted |
| JournalLines | `acc` | entry+sequence; account indexes; separate line-dimension indexes | Through parent | Sole financial truth; immutable after post |
| PostingReceipts | `acc` | unique company+operation+idempotency key + fingerprint | Required | Retain by policy |
| PeriodCloseRuns | `acc` | period+run; status/date/policy-version | Required | Append audit history; Slice 3 |

Persistence/baseline strategy:

1. Real Accounting EF migrations.
2. No Fiscal Years/Periods recreation.
3. Rebaseline development persistence so `InitialAccounting` owns `acc.Currencies` from the first Accounting migration and `InitialHr` never creates `hr.Currencies`. There is no Currency cutover/data-copy migration and no demo-data preservation requirement.
4. `IsDefault` and `ExchangeRateToDefault` are not retained, migrated, or backfilled. Accounting owns Functional Currency through `AccountingCompanySettings` and historical FX through `ExchangeRateType` + `ExchangeRate` only.
5. Seed only explicitly approved technical defaults; never invent statutory COA.
6. `FunctionalCurrencyId` is established through normal Accounting setup together with a valid `PrimaryBookId`; it is not inferred or backfilled from former HR Currency state.
7. Opening balances/legacy migration handled by separate cutover plan.

Posting transaction owns journal transition, freezing the same journal lines as
posted truth, receipt and mandatory audit in one unit/commit boundary. GL/TB read
directly from posted journal lines. Optional period/account balance tables are
rebuildable read projections, never a second source of financial truth.

## 11. API / CQRS / contracts

These are target contracts, not current endpoint claims. Controllers dispatch
through `ISender`; handlers use narrow Application ports.

| Operation | Type | Target route/message | Permission | Error/concurrency contract |
| --- | --- | --- | --- | --- |
| Account list/tree/detail | Query | `GET /api/v1/accounts...` | Accounts:View | scoped criteria/errors |
| Account mutations | Command | accounts family | Accounts:Create/Edit/Archive/Restore by endpoint | duplicate/stale/in-use 409 |
| Dimensions | CQRS | accounting-dimensions family | exact DimensionDefinitions/DimensionValues/AccountDimensionPolicies action | duplicate/stale 409 |
| Books/Journals setup | CQRS | accounting-books/journals | exact Books/JournalDefinitions action | duplicate/stale 409 |
| Exchange-rate types/rates | CQRS | accounting-exchange-rates | exact ExchangeRateTypes/ExchangeRates action | duplicate/effective-version 409 |
| Link Accounts | CQRS | account-mappings | AccountMappings:View/Create/Edit by endpoint | typed reference/currency/missing-reference errors |
| Profile resolution preview | Query | posting-profiles/resolve-preview | PostingProfiles:Resolve | zero/ambiguous diagnostic |
| Journal page/detail | Query | journal-entries | Journals:View | scoped 404/403 |
| Policy list/detail and scoped user/role lookups | Query | document-approval-policies | DocumentApprovalPolicies:View | Scoped IDs and typed targets |
| Policy create/edit/activate | Command | document-approval-policies | DocumentApprovalPolicies:Create/Edit/Activate respectively | Validate assignments, reject stale versions |
| Journal create/update | Command | journal-entries | Journals:Create/Edit respectively | RowVersion 409 |
| Submit/approve/reject/return | Command | journal lifecycle | Journals:Submit/Approve/Reject/ReturnForRevision respectively | Invalid policy, wrong level, revoked access, SoD or stale review |
| Posting preview | Query/validation | journal posting-preview | Journals:View/Create | no state change |
| Post | Command | journal post | Journals:Post | stale/key/period/profile 409 |
| Reverse/correct/void | Command | journal reverse/correct/void | Journals:Reverse / Journals:Void | period/idempotency/policy errors |
| General Ledger | Query | general-ledger | Ledger:View | bounded/server-paged |
| Trial Balance | Query | trial-balance | Ledger:View | deterministic aggregate |

Core GL introduces no mandatory new external producer. The future stable posting
boundary is nevertheless frozen now: source modules send typed accounting
purpose/components, debit/credit effects and accounting context; they never send GL
AccountIds. Source modules own business calculations; Accounting owns account
resolution, journal construction and ledger truth.

## 12. Web experience

Prepared UI/design references: none supplied yet. Any later Google/Figma/image/
prototype reference is design input only.

| Capability | Required/Deferred/Excluded | Notes |
| --- | --- | --- |
| Administration → Document Approval Policies | Required in Slice 2 (Angular) | Select document type, add/remove/reorder levels, assign users or roles, select a rule per level and show a minimum input only for `MinimumCount` |
| Journal Entry review | Required in Slice 2 (Angular) | Show level, approvals received/required and history, with authorized decision actions |
| COA Tree | Required | Hierarchy/search/detail/actions |
| List/Grid | Required | Setup/journals/GL |
| Cards | Deferred | Only if a concrete workflow benefits |
| Detail | Required | Account/journal/posting evidence |
| Create/Edit | Required | Setup + draft journal where lifecycle permits |
| Search/Filter/Sort | Required | Server-owned for large sets |
| Pagination | Required | Journal/GL |
| Bulk actions | Deferred | No bulk posting V1 |
| Import | Deferred | Separate atomicity/duplicate contract |
| Export/Report | Required | GL/TB same authorized dataset |
| Realtime | Deferred | Correctness never depends on realtime |
| Notifications | Deferred | Workflow correctness never depends on notification delivery |

### Shared/reusable component mapping

| UI need | Existing shared component | Decision |
| --- | --- | --- |
| COA hierarchy | `SplitTreeView` / `HierarchicalTreeList` | Reuse; generic extension only if needed |
| Page actions | `PageHeader` | Reuse |
| Lists/ledger | `MyDataGrid` | Reuse |
| Forms | `MyForm` + shared form shell/fields | Reuse |
| Local mock drafts | shared `MyForm` / `AppForm` mock action | Required on every writable Accounting form after authoritative prerequisites load; current reachable compatibility forms follow the rule until replaced, without counting as child completion |
| Confirmation | shared confirmation dialog | Reuse |
| Loading/empty/error | shared feedback/loaders | Reuse |
| Journal lines | shared form/grid primitives | Feature-local composition first; promote only if genuinely generic |

## 13. Mobile experience

| Capability | Required/Deferred/Excluded | Notes |
| --- | --- | --- |
| COA tree | Required | Touch-friendly hierarchy |
| Setup lists/forms | Required | Native responsive layout |
| Journal draft/edit | Required | Online-authoritative |
| Administration → Document Approval Policies | Required in Slice 2 | Native level editor with user and role multi-selects, order controls, per-level rule and conditional minimum input |
| Journal Entry review and posting | Required | Show level, approvals received/required and history. Enforce DEC-010 and D-052 on each online action |
| GL/TB | Required | Server-paged/aggregate |
| Offline financial mutation | Excluded | No local success synthesis |
| Cached read | Deferred | Requires approved offline-read policy |
| Import | Excluded V1 | Not first mobile slice |

If connectivity is lost after mutation submission, reconcile authoritative state
before offering another financial mutation.

### Mobile shared/reusable component mapping

| UI need | Existing shared component | Decision |
| --- | --- | --- |
| COA hierarchy | `AppHierarchicalTree` | Reuse/extend generically |
| Lists | `AppListScreen` + `AppDataTable` | Reuse |
| Forms | `AppForm` + sections/tabs/stepper/controls | Reuse |
| Page shell | `AppPageHeader` | Reuse |
| States | `AppStateView` | Reuse |
| Confirmations | `ConfirmationDialog` | Reuse |
| Journal lines | shared primitives | Domain composition unless generic reuse is proven |

### Slice 1 UI Pattern map

The child contracts are the detailed authority; this table prevents a generic
Ledger Setup renderer or an arbitrary tabs layout from becoming the implicit
screen design.

| Child surface | Web / Mobile pattern decision |
| --- | --- |
| Fiscal Years, Currency, Dimension Definitions/Values, Books, Journal Definitions, Exchange Rate Types/Rates, Posting Profile management | `P-001` Server-managed Grid/CRUD, with each contract classifying Grid/Table/Cards/Detail and optional views separately |
| Accounts | `P-002` Tree + Master/Detail, with a secondary P-001 record list where contracted |
| Account Dimension Constraints and Link Accounts | `P-006` Scoped Relationship/Mapping Editor |
| Company Settings | `P-005` Singleton Settings Editor |
| Ledger Setup overview | `P-007` Settings Navigation Hub |
| Resolve Preview | read-only diagnostic sub-surface inside the Posting Profiles route; it does not become a second CRUD feature |

`P-003` is not used to group independent Ledger Setup resources with different
APIs or lifecycles. `P-004` remains a Candidate Stepper and cannot authorize UI
implementation. Exact sources, platform adaptations and R/D/E decisions live in
the current v2 decomposition contracts.

### Bilingual business-name invariant

English/Arabic UI translation does not replace bilingual business data. Every
named Slice 1 master stores, validates, transports, edits and displays distinct
`NameAr` and `NameEn` values across API, Web and Mobile: Fiscal Year and Period
where named by contract, Currency, Account, Dimension
Definition, Dimension Value, Book, Journal Definition, Exchange Rate Type and
Posting Profile. Create and edit require both values; detail keeps both visible;
lists/cards use the current-locale value with a documented fallback and may expose
the other value where useful. Search/sort contracts include each name where the
collection supports name criteria.

Records that have no authored business name—Accounting Company Settings,
historical Exchange Rate, Account Mapping and resolve-preview results—must not gain
fake name columns. They display localized Arabic/English names from referenced
owners while persisting stable IDs. Mock generators must produce valid values for
both names on named writable masters and must never fabricate referenced identity,
scope or concurrency.

## 14. 5-point structured-data parity audit

| Audit point | Web | Mobile | Decision |
| --- | --- | --- | --- |
| Creation | Required | Required | Dedicated controls; no JSON entry |
| Editing | Required | Required | Preserve child lines + RowVersion |
| Viewing | Required | Required | Read-only detail + lifecycle/audit |
| Listing & Filtering | Required | Required | Server criteria/status/account filters |
| Mock/Test Data Generator | **Mandatory on every writable Accounting data-entry journey** | **Mandatory on every writable Accounting data-entry journey** | One shared form action fills a realistic, valid local draft only; it never submits, persists, fabricates IDs/RowVersion/tenant/company/posting/auth state, or bypasses server validation. Read-only, report-only, and query-only screens are explicitly N/A and must not fabricate data. Availability follows the shared platform preference/contract and is not gated by build environment flags. |

## 15. Reporting / import / export / files

- GL and Trial Balance are Required.
- Export uses the same server-authorized dataset/criteria.
- Formal statements, saved templates, mappings, Builder and Balance Sheet/Profit and Loss reports are Required in Slice 5 of this master after GL/TB.
- Cash Flow, IFRS and jurisdiction extensions remain staged in Slice 5G until policy is approved.
- Journal import Deferred.
- Attachments not Required for manual Core GL V1.
- Notifications Deferred for Core GL V1.

## 16. Integrations and side effects

| Integration | Direction | Trigger | Contract | Failure/recovery |
| --- | --- | --- | --- | --- |
| Platform auth/scope | Platform → Accounting context | Every request | Existing actor/scope/permissions | Fail closed |
| HR Currency consumers | Accounting → HR | Currency lookup/validation | Stable Accounting `IAccountingCurrencyCatalog`; HR persists business CurrencyCode snapshots only | Fail closed for new invalid/inactive code; snapshots remain readable without HR Currency persistence |
| HR organizational references | HR → Accounting | Only when an enabled dimension/source requires Branch/CostCenter | Stable HR Contract/projection; never HR DbContext/FK | Unavailable source type is not selectable; existing mapping remains diagnosable |
| Fiscal year/current period state | Accounting internal | Posting | Existing Fiscal Years/year-generated periods | Slice 1 reuses current authority; fail invalid posting |
| Month Closing | Accounting internal | Slice 3 close/reopen | New additive PeriodClose policy/run contract | Audited blocking/warning checks; no Fiscal Years rebuild |
| Contacts projection | Contacts → Accounting | Existing party events | Current inbox/projection | Not required for manual GL |
| Future source posting | Source → Accounting | Approved fact | Future stable posting Contract | Inbox/outbox/idempotency |

## 17. Non-functional requirements

### Performance and scale

- Server paging/aggregation for large data.
- Trial Balance never loads all ledger rows into a client.
- Indexed company/book/period/account/profile access paths.
- Numeric posting/query budgets must be measured before production G4 (RISK-007).

### Reliability

- Posting/reversal/correction atomic.
- Idempotency survives response loss/retry.
- Restart cannot produce partial ledger state.
- No background job is required to make the financial commit correct.

### Observability

- Structured logs with journal/posting/company IDs; no sensitive payload dumps.
- Metrics: posting success/failure/conflict latency, profile-resolution failure,
  period-block rejection, GL/TB latency.
- Existing correlation/trace infrastructure.
- Production dashboards/alerts follow PROD-024.

### Localization/accessibility/security

- Arabic/English + RTL.
- Keyboard-complete Web editing and screen-reader semantics.
- Touch/phone/tablet behavior on Mobile.
- Shared form validation/focus/error behavior.
- Server authority for scope/permission/lifecycle.

### Privacy and data handling

- Financial/audit data company-scoped.
- Logs redact secrets/unnecessary sensitive descriptions.
- Export requires same authorization as query.
- Retention/deletion follows DEC-007; no unsupported deletion promise.
- Backup/restore evidence follows PROD-023.

### Commercial/legal applicability

No new pricing/subscription/refund/AI/UGC terms. Existing tenant/module entitlement
remains Platform-owned. Jurisdiction-specific financial obligations remain DEC-007.

## 18. Test and verification matrix

| Requirement | Domain | Application | Integration | API | Web | Mobile | E2E/manual |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Balanced posting | Unit | Handler | SQL transaction | error contract | preview | preview | balanced/unbalanced |
| Current period guard | policy | handler | Accounting DB | 409 | blocked state | blocked state | current Fiscal Year/period ineligible then post |
| Month Closing | policy | orchestration | close-run/readiness persistence | typed close/reopen errors | close checklist | close checklist | soft-close/close/lock/reopen in Slice 3 |
| Idempotency | fingerprint | handler | SQL duplicate/concurrency | same/mismatch | reconcile retry | reconcile retry | response-loss retry |
| Concurrent post | invariant | transaction orchestration | SQL concurrency | one success/conflict | refresh conflict | refresh conflict | parallel requests |
| Policy placement | Company scope | Independent policy and journal permissions | Deny cross-company access | Enforce policy and journal claims separately | Verify Administration menu, direct route and read-only behavior | Same on device | An approver can act without policy access. A policy editor without journal permissions cannot approve. |
| Document approval | `AnyOne`, `All`, `MinimumCount` per level | Direct users, overlapping roles, revoked access and blocked levels | Concurrent distinct votes count once each and advance only once | Reject invalid thresholds, duplicate votes and stale levels | Edit and reopen rules, clear hidden minimum, show progress | Same on device | Verify 1 of 2, 2 of 5 and 2 of 2 in sequence. Block early posting and unauthorized self-approval. |
| Approval invalidation | lifecycle | handler | DB | transition error | action/refetch | same | edit-after-approval |
| Profile resolution | resolver | handler | effective-date DB tests | diagnostic | preview | preview | zero/two rules |
| Reverse/correct/void | lifecycle | handler | linked journal effects | typed contract | flow | flow | original unchanged |
| Link Accounts | mapping policy | handler | typed reference/effective mapping | diagnostics | setup/coverage | setup/coverage | BankAccount + ContactGroup fixtures |
| Dimensions | validation | handler | constraints | field errors | line/form errors | same | invalid combination |
| Company isolation | policy | store | SQL scope | 403/404 | server denial | server denial | cross-company |
| GL/TB reconcile | calculations | query | SQL fixture | typed totals | grid/export | table/export | numeric fixture |
| UI reuse | N/A | N/A | N/A | N/A | architecture/component tests | architecture/component tests | visual parity |

## 19. Rollout and migration plan

1. DEC-008/DEC-009/DEC-010 are resolved for Core GL V1; do not reopen them silently.
2. Keep branch-balanced/intercompany behavior out until a separate requirement reopens DEC-009.
3. Rebaseline development migrations so Accounting owns Currency from `InitialAccounting`, HR never creates a Currency table, current Fiscal Years remain intact, and Slice 1 adds no independent period-close behavior.
4. Deploy API schema/contracts before consuming clients.
5. Do not seed statutory COA; only approved technical defaults.
6. Use production migration/backup gates PROD-016/PROD-023.
7. Production smoke:
   - create setup/account;
   - create/submit/approve/post balanced journal;
   - verify GL/TB;
   - retry same posting and prove no duplicate;
   - use current Fiscal Year/period state to prove an ineligible posting is rejected;
   - in Slice 3, run Month Close and prove SoftClosed/Closed/Locked policy;
   - reverse/correct/void and prove original unchanged;
   - prove cross-company denial.
8. Observe posting and GL/TB metrics via PROD-024.
9. After real financial postings begin, prefer forward-fix; database restore alone
   must not be used to erase acknowledged external/financial reality.

## 20. Risks

| Risk | Likelihood | Impact | Mitigation | Owner | Trigger |
| --- | --- | --- | --- | --- | --- |
| RISK-006 Opening/migration data quality | Medium | High | Separate cutover plan + reconciled trial migrations | Accounting + Data | Real source selected |
| RISK-007 Unknown production scale | Medium | High | Representative posting/GL/TB benchmark before G4 | Accounting + Performance | Production approval |
| Incorrect book/currency implementation drift | Medium | High | Enforce resolved DEC-008 contract; no stored reporting ledger/additional books in V1 | Product + Architecture | Slice 1 |
| Weak SoD policy implementation | Medium | High | Enforce resolved DEC-010 baseline + server tests | Product + Security + Finance | Slice 2 |
| Branch/intercompany scope creep | Medium | High | DEC-009 is Deferred; require separate plan before adding balancing behavior | Product + Architecture | Requirement enters scope |
| Fiscal Years scope regression | Medium | High | Slice 1 consumes current lifecycle only; Month Closing is explicit additive Slice 3 work | Accounting Architecture | Any period-lifecycle change |
| Shared UI duplication | Medium | Medium | Mandatory reuse mapping/review | Web/Mobile | Before new primitive |

### Assumptions

| Assumption | Impact if wrong | Validation trigger | Owner |
| --- | --- | --- | --- |
| New levels default to `AnyOne`. `All` and `MinimumCount` count distinct eligible people resolved at submission. | Role membership changes may require a fresh review | Confirm the defaults and role expansion with overlapping roles at Slice 2 preflight | Product + Platform + Accounting |
| Manual journal proves posting backbone | Another source may be needed sooner | Core GL acceptance | Accounting Product |
| Current Fiscal Years/year-generated period state is sufficient for Slice 1 setup and initial posting-guard integration | Period lifecycle work must remain in Slice 3 | Posting guard design | Accounting Architecture |
| Party not Required for manual GL | Optional source/party link may be needed | Journal contract review | Accounting Product |

## 21. Decision log

See `DECISIONS.md` (`D-035..D-044` record the completed 2026-12-19 Grill-Me
outcomes, including Option B hybrid `Void` + `Reverse`, removal of separate
the unified Account hierarchy, unified `Account Determination`, unified
`AccountingCompanySettings`, built-in `Branch`/`CostCenter` dimensions with
percentage distribution, starter templates/journals, and `API → web-angular →
mobile-react` vertical delivery).

## 22. Open questions

| Question | Owner | Blocking? | Due | Resolution |
| --- | --- | --- | --- | --- |
| DEC-007/032/033/034 external tax/e-invoicing integration | Product + Finance + Compliance | No for Core GL screens; Yes for external tax integration slice | External tax-platform integration slice | Deferred (`D-035`) |
| DEC-029 hierarchy simplification | ERP owner + Accounting | No | Resolved 2026-12-19 | Resolved (`D-036`) |
| DEC-030 account-code experience | ERP owner + Accounting | No | Resolved 2026-12-19 | Resolved (`D-037`) |
| DEC-031 new-company COA onboarding | ERP owner + Accounting | No | Resolved 2026-12-19 | Resolved (`D-038`) |
| DEC-008 book/currency model | Product + Architecture | No | Updated 2026-12-19 (`D-040`) | Resolved |
| DEC-009 branch/intercompany | Product + Architecture | No; capability Deferred | Before enabling | Resolved/Deferred |
| DEC-010 SoD/override/reopen & hybrid Void | Product + Security + Finance | No for baseline | Updated 2026-12-19 (`D-042`) | Resolved |
| Representative scale | Accounting + Performance | Yes for production G4 | Before Slice 4 exit | RISK-007 |

## 23. Implementation phases

### Feature Decomposition Gate

Slice 1 contains materially different setup workflows, so it is explicitly
`Decompose`. Each child has its own Screen/Workflow Contract and independent
acceptance boundary. `accounting-ledger-setup` remains the integration/history
umbrella and does not replace these child contracts.

| Slice | Decision | Feature ID | Screen/Workflow Contract | Boundary / independent acceptance |
| --- | --- | --- | --- | --- |
| Slice 1 — Ledger setup spine | Decompose | `ledger-setup-currency` | [`documentation/plans/business/accounting-core-gl/decomposition/ledger-setup-currency.md`](decomposition/ledger-setup-currency.md) | Accounting-owned Currency master, lifecycle and active catalog/consumer lookup are independently verified |
| Slice 1 — Ledger setup spine | Decompose | `ledger-setup-coa-hierarchy` | [`documentation/plans/business/accounting-core-gl/decomposition/ledger-setup-coa-hierarchy.md`](decomposition/ledger-setup-coa-hierarchy.md) | Account tree/detail/lifecycle, parent-derived proposal and Web Excel import are independently verified |
| Slice 1 — Ledger setup spine | Decompose | `ledger-setup-dimensions` | [`documentation/plans/business/accounting-core-gl/decomposition/ledger-setup-dimensions.md`](decomposition/ledger-setup-dimensions.md) | Dimension definitions/values and account-dimension policy workflow are independently verified |
| Slice 1 — Ledger setup spine | Decompose | `ledger-setup-books-journals` | [`documentation/plans/business/accounting-core-gl/decomposition/ledger-setup-books-journals.md`](decomposition/ledger-setup-books-journals.md) | Book and Journal definition/numbering setup are independently verified without JournalEntry runtime |
| Slice 1 — Ledger setup spine | Decompose | `ledger-setup-company-settings` | [`documentation/plans/business/accounting-core-gl/decomposition/ledger-setup-company-settings.md`](decomposition/ledger-setup-company-settings.md) | Functional Currency + Primary Book singleton configuration is independently verified |
| Slice 1 — Ledger setup spine | Decompose | `ledger-setup-exchange-rates` | [`documentation/plans/business/accounting-core-gl/decomposition/ledger-setup-exchange-rates.md`](decomposition/ledger-setup-exchange-rates.md) | Exchange Rate Types + historical/versioned rate series are independently verified |
| Slice 1 — Ledger setup spine | Decompose | `ledger-setup-link-accounts` | [`documentation/plans/business/accounting-core-gl/decomposition/ledger-setup-link-accounts.md`](decomposition/ledger-setup-link-accounts.md) | Direct typed/effective purpose mappings with truthful source capabilities are independently verified |
| Slice 1 — Ledger setup spine | Decompose | `ledger-setup-posting-profiles` | [`documentation/plans/business/accounting-core-gl/decomposition/ledger-setup-posting-profiles.md`](decomposition/ledger-setup-posting-profiles.md) | Posting Profile lifecycle + deterministic resolve-preview diagnostics are independently verified |
| Slice 1 — Ledger setup spine | Decompose | `ledger-setup-integration-verification` | [`documentation/plans/business/accounting-core-gl/decomposition/ledger-setup-integration-verification.md`](decomposition/ledger-setup-integration-verification.md) | Cross-child navigation/permissions/i18n/client integration and umbrella Phase 06 verification are independently reconciled |
| Slice 5 — Classification and statements | Decompose | `account-type-catalog` | [`documentation/plans/business/accounting-core-gl/decomposition/account-type-catalog.md`](decomposition/account-type-catalog.md) | Dynamic AccountType catalog, fixed NatureCode compatibility and the entry contract for saved statement templates |

**Slice 1 decomposition contract gate: Closed — v2 contracts and UI Pattern Gates
reviewed 2026-09-25.** The nine current child Screen/Workflow Contracts remain the
package traceability set. Their
dependency order is preserved in `SLICE-01-LEDGER-SETUP-EXECUTION.md`, but the
current human run is controlled by that roadmap's single active-step marker and
starts with the Fiscal Years revalidation contract. Existing umbrella runtime is
evidence to reconcile; it does not count as completion of a child package by itself.

Implementation is vertical across API/Web/Mobile/tests.

| Phase | Goal | Dependencies | Deliverables | Entry gate | Exit gate |
| --- | --- | --- | --- | --- | --- |
| Slice 0 — Gate freeze | Resolve required decisions and freeze contracts | This plan | DEC resolutions + feature docs | Plan drafted | **Complete 2026-09-20 for Slice 1 authority** |
| Slice 1 — Ledger setup spine | Company-owned parent/child COA, dimensions, primary book, journals, currency, rates and account determination | Current Fiscal Years and DEC-008/009/010 | Domain, persistence, API, Angular and Mobile setup plus migrations and tests | Revalidate prior evidence against D-036 through D-053 and the active roadmap | One valid posting context configured end to end without journal posting |
| Slice 2 — Journal & posting | Shared document approval first, then journal review and posting | Slice 1, DEC-010, D-052, D-053 | Policy and journal workflows across API, Angular and Mobile, SQL tests | Valid posting context and reviewed Platform approval contract | Only a fully approved or explicitly exempt journal posts exactly once |
| Slice 3 — Ledger verification + Month Close | GL/TB + drill-through + reverse/correct/void + additive independent period close | Slice 2 | Queries/views/corrections + Month Closing/readiness/reopen integration | Posted fixture | Journal↔GL↔TB reconciles; Month Close blocks correctly; history preserved |
| Slice 4 — Hardening & release | Performance/observability/migration/recovery/smoke | 1–3 | Scale evidence + release gates | Workload agreed | G0–G4 green for release scope |
| Slice 5 — Classification and statements | Dynamic AccountType, saved templates, mappings, Builder and Balance Sheet/Profit and Loss reports | Slice 3 + approved reporting policy | Catalog, template, mapping, Excel and statement evidence | Core GL posting/TB verified | Reports reconcile and published template versions are traceable |

Later subledger plans start only after Slice 3 proves the backbone.

### Sequential review and delivery

Use the following nine stages to schedule the Accounting review and corrective
work. They group existing slices and feature steps without renumbering them.
The [Slice 1 roadmap](SLICE-01-LEDGER-SETUP-EXECUTION.md#human-execution-sequence-current-run)
alone controls active status. Within a stage, finish and close each listed step
before starting the next. Later slices still require their own reviewed contracts
and authorization. Planning this sequence does not accept any implementation.

| Stage | Existing scope | Work in order | Evidence needed to advance |
| ---: | --- | --- | --- |
| 1 | Slice 1, Step 01 | Fiscal years and periods | Apply D-054 (twelve calendar months), verify period coverage and lifecycle, company current year and personal selection, then close the manual scenario |
| 2 | Slice 1, Steps 02–03 | Currency, account tree, onboarding and Excel | Resolve RISK-022 through RISK-025. Verify the selected currency, valid tree, scoped setup actions and atomic import |
| 3 | Slice 1, Steps 04–07 | Cost center and dimension integration, books and journals, company settings, rates | Verify source ownership, inherited policies, one primary book, numbering, eligible defaults and dated rates |
| 4 | Slice 1, Steps 08–09 | Link Accounts, then Posting Profiles and preview | Resolve RISK-026. Verify valid posting targets, no match, ambiguous match and inactive dependencies |
| 5 | Slice 1, Step 10 | End-to-end setup of a clean test company | Prove isolation and repeatability across API, Angular and Mobile. Recheck all five risks and close Slice 1 before journal work |
| 6 | Slice 2, first dependency | Platform document approval in company Administration | Exercise users, roles, all three level rules, duplicate votes, stale access and version snapshots using a review fixture (D-052, D-053) |
| 7 | Slice 2, journal workflow | Journal draft, validation, review, rejection, revision and posting | Verify the real journal integration with Stage 6. Only balanced, eligible and authorized entries post, with one effect on retries |
| 8 | Slice 3 | General Ledger, Trial Balance, drill-through, corrections and month close | Reconcile journal lines to ledger and trial balance, verify reversal and void rules, reject ineligible periods and audit reopening |
| 9 | Slice 4 | Release readiness for the authorized Core GL scope | Record performance, recovery, migration and monitoring evidence and pass applicable G0–G4 gates. Keep the separate fiscal integration boundary in D-047 |

If a check fails, correct its owning feature and repeat the failed and dependent
cases. Record evidence and user acceptance before closing the step. No separate
second sign-off is required merely because a stage groups several steps.

### Slice 1 execution authority

`SLICE-01-LEDGER-SETUP-EXECUTION.md` is the single roadmap for Slice 1 dependency
order and status. It contains the historical package IDs for traceability and the
current human sequence, but it is the only document that moves the active-step
marker. Work one feature at a time in the fixed order API → Web → Mobile →
integrated live verification → documentation/closure.

Every human feature step has a mandatory **user manual-acceptance gate** after its
API/Web/Mobile automated evidence is complete. The implementation agent must send
the user a detailed, executable manual scenario covering prerequisites, roles and
permissions, test data, Web and actual Mobile/device actions, Arabic/English and
RTL/LTR behavior, expected results, negative/security/read-only/concurrency cases,
cleanup and evidence to capture. The feature remains `Active`; Phase 06 must not be
marked `Verified`, documentation/closure must not be marked `Closed`, and the next
step must not become `Active` until the user explicitly confirms acceptance. A
failed or partially completed scenario keeps the same step Active and produces a
documented retest scenario after correction.

Every scenario and retest must be a completed, feature-specific instance of
[`MANUAL_ACCEPTANCE_SCENARIO_TEMPLATE.md`](MANUAL_ACCEPTANCE_SCENARIO_TEMPLATE.md). The current Step 01 instance is
[`manual-acceptance/FISCAL-YEARS-STEP-01.md`](manual-acceptance/FISCAL-YEARS-STEP-01.md); later steps receive their own versioned
file when their API/Web/Mobile evidence is ready. A generic checklist or a link to
automated results is not sufficient evidence of the user's manual journey.

The active first feature and its complete UI Pattern Gate are recorded in
[`decomposition/fiscal-years.md`](decomposition/fiscal-years.md). That contract is the only detailed authority for
Fiscal Years; this master plan does not duplicate its screen or API details.
Currency and all later steps remain queued or blocked until Fiscal Years is
verified, explicitly accepted by the user, and closed. Historical package completion
is evidence only until its current contract and live journey are revalidated.

### Post-implementation verification and customer education

| Slice | Customer Education Pack | Closure rule |
| --- | --- | --- |
| Slice 0 — Gate freeze | N/A — planning only | Planning evidence complete |
| Slice 1 — Ledger setup spine | Required | Phase 06 must record `Verified`, then Phase 07 publishes the verified setup/training/video guide before Slice 1 is `Closed` |
| Slice 2 — Journal & posting | Required | Phase 06 `Verified` → Phase 07 customer guide/video material → `Closed` |
| Slice 3 — Ledger verification + Month Close | Required | Phase 06 `Verified` → Phase 07 customer guide/video material → `Closed` |
| Slice 4 — Hardening & release | N/A unless customer-visible behavior changes | Release evidence/G4 plus any education update required by a customer-visible change |

## 24. Acceptance criteria

- [x] Business outcome and first slice explicit.
- [x] Discovery/evidence/spec exist.
- [x] Current vs target separated; Fiscal Years not re-planned; Month Closing explicitly additive later work.
- [x] Assumptions have triggers.
- [x] Ownership/source of truth explicit.
- [x] Lifecycle/invariants/rules/edge cases defined.
- [x] Security/company scope server-authoritative.
- [x] Target persistence/API/integration design explicit.
- [x] Web/Mobile R/D/E + reusable-component mappings explicit.
- [x] Every Slice 1 child uses a current v2 UI Pattern Gate with no Candidate pattern.
- [x] Named Accounting masters require separate Arabic/English stored names across API/Web/Mobile create, edit, view, list and mock-draft journeys.
- [x] Slice 1 child execution packages, dependency order and Screen Contract gates explicit.
- [x] Test matrix and rollout/recovery defined.
- [x] Privacy/commercial/legal applicability reviewed.
- [x] DEC-008 resolved for Book/Currency V1 schema.
- [x] DEC-009 branch balancing/intercompany explicitly Deferred.
- [x] DEC-010 baseline resolved before approval/posting implementation.
- [x] DEC-035 resolved by D-053 for shared service ownership and Administration placement.
- [ ] Verify D-052 and D-053 across API, Angular and Mobile before accepting Slice 2.
- [x] DEC-007 impact is separated from Core GL by D-047. Statutory submission, signing and retention remain a required gate for the later integration slice.
- [ ] RISK-007 closed before production G4.

### G0–G4 status

| Gate | Status | Reason |
| --- | --- | --- |
| Preflight | PASS for plan drafting | Discovery/evidence/spec and approval exist |
| G0 Scope & ownership | RE-SCORE REQUIRED | D-045..D-049 changed the COA, tax boundary and import surface. The canonical books must be regenerated before a pass can be claimed. |
| G1 Business readiness | RE-SCORE REQUIRED | Hierarchy, posted correction semantics, analytic rounding and onboarding import now have explicit decisions, but the matrices and acceptance rows still need reconciliation. |
| G2 Architecture readiness | RE-SCORE REQUIRED | Persistence, migration, journal approval policy and import diagnostics changed after the prior pass. Runtime contracts and schema evidence must be rechecked. |
| G3 Product/client readiness | RE-SCORE REQUIRED | Web Angular is the target, Web Excel import is Required, Mobile workbook upload is Deferred, and the old level screens must be removed from both client contracts. |
| G4 Delivery readiness | BLOCKED | Production scale and jurisdiction-dependent release decision remain |

The overall release plan is not production-ready while G4 remains blocked. Slice 1
is authorized only through the roadmap's single active-feature rule; current v2
contracts make later children planning-ready but do not activate them. Later slices must satisfy their own entry
conditions; Slice 3 must gate the new Month Closing/per-period lifecycle before work.

### Phase 00 implementation-preflight revalidation — 2026-09-20

Phase 00 source inspection found that Currency had previously been modeled inside
HR Organizational Structure, confirmed that HR financial facts persist CurrencyCode
rather than CurrencyId relationships, and confirmed that several long-term Link
Account source masters do not yet exist. Because the repository is still development
only with no customer data to preserve, D-020 is implemented as a clean baseline:
Accounting owns Currency from `InitialAccounting`, `InitialHr` never owns/persists a
writable Currency master, and HR validates CurrencyCode snapshots through the
Accounting Contract. Functional Currency/Primary Book live in
`AccountingCompanySettings` and are established through normal Accounting setup;
typed source mappings become available only with real owner Contracts.

After these corrections, G0–G3 remain **PASS for Slice 1**. The findings do not
expand Slice 1 into JournalEntry/posting/GL/Month Close and do not create a second
Currency owner. G4 remains blocked only by production scale/jurisdiction release
evidence.

## 25. Handoff

Continue Slice 1 through the child packages in
`SLICE-01-LEDGER-SETUP-EXECUTION.md`, one child at a time by default. Extend the
existing Accounting module/Fiscal Years slice; do not create parallel services,
schemas, ownership or UI primitives. Preserve the umbrella
`accounting-ledger-setup` package for integration/history evidence and final Phase 06
reconciliation. Preserve one central posting engine, immutable history, idempotency,
company isolation, SoD and period authority.

Execution must use the plan-aware feature workflow: Phase 00 Implementation
Preflight → Phases 01–05 implementation → Phase 06 Verification & Acceptance.
Customer-facing education for Slice 1 starts only after Phase 06 records
`Verified`; Phase 07 then completes the Customer Education Pack and closure.

### Canonical documents to update during implementation

- [`documentation/modules/accounting/ARCHITECTURE.md`](../../../modules/accounting/ARCHITECTURE.md)
- [`documentation/modules/accounting/DELIVERY-ROADMAP.md`](../../../modules/accounting/DELIVERY-ROADMAP.md)
- Accounting API implementation profile(s)
- feature-scoped request/review evidence under `documentation/modules/accounting/features/<feature>/`
- Web/Mobile Accounting feature profiles
- required-file manifests/recipe registrations/generated packets
- ADR only for a material new architecture decision

## 26. Central note references

| Note ID | Type | Reason |
| --- | --- | --- |
| DEC-007 | Decision | Jurisdiction/statutory/retention |
| DEC-008 | Decision | Book/currency model |
| DEC-009 | Decision | Branch/intercompany balancing |
| DEC-010 | Decision | SoD/override/reopen |
| DEC-036 | Decision | Closed by D-054, twelve months for every fiscal year |
| RISK-022 to RISK-026 | Risks | Setup findings and regression checks in the [central registry](../../notes/KNOWN_RISKS.md) |
| RISK-006 | Risk | Migration data quality |
| RISK-007 | Risk | Production scale not measured |
| PROD-016 | Production | Release-controlled DB migrations |
| PROD-023 | Production | Backup/restore/RPO/RTO |
| PROD-024 | Production | Observability/dashboard/alerts |

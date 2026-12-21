# Account Type Catalog — Screen / Workflow Contract

> Contract version `2.0`.
> Execution order API → Web → Mobile → integrated live verification → documentation/closure.

## 0. Contract metadata

| Field | Value |
| --- | --- |
| Contract version | `2.0` |
| Plan ID | `accounting-core-gl` |
| Authorized slice | `Slice 5 — Dynamic AccountType and Financial Statement Classification` |
| Child Feature ID | `account-type-catalog` |
| Child feature name | Dynamic Account Type Catalog |
| Owner | Accounting / Core GL and Reporting |
| Depends on | Core GL Slice 3 posted ledger/GL-TB contract and existing COA compatibility model |
| Execution status | `Queued — Web implementation prepared` |
| Status evidence | `accounting-core-gl/PLAN.md` integrated classification roadmap |

## 1. Child boundary and outcome

Accounting administrators can maintain company-scoped Account Type definitions with bilingual labels and a stable fixed `NatureCode`. Definitions can be listed, searched, created, edited with optimistic concurrency, archived, restored, and consumed through a lookup contract.

Independent acceptance outcome is an authenticated API-backed catalog with company isolation, explicit permissions, validation, audit fields, and an applied EF migration. This slice does not change Account posting behavior or statement templates.

Outside this child are account FK backfill, Excel dropdown integration, financial statement templates, Group/Subgroup builder, mapping review, and report generation.

## 2. UI Pattern Gate (mandatory before implementation)

| Screen ID | Platform | Route / entry | User job | Data / interaction shape | Primary Pattern ID | Sub-pattern / form decision | Exact reviewed reference source path | Platform status | Grid / Table / Cards / Tree / Detail / Report / Import / Export / Chart (R/D/E) | Loading / empty / error / forbidden / dirty / conflict states | Offline policy | Mock-data policy | Permission / scope | Responsive / RTL / accessibility | Deviation and reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| account-type-catalog | Web | `/accounting/ledger-setup/account-types` | Maintain company account classifications | Paginated collection with create/edit/archive/restore dialog | P-001 | Reuse collection page and shared form dialog | `web-angular/src/app/modules/accounting/ledger-setup/pages/currencies-page/currencies-page.ts` and `currencies-page.html` | Adapted | Grid Required, Table Deferred, Cards Deferred, Tree Excluded, Detail Deferred, Report Excluded, Import Excluded, Export Excluded, Chart Excluded | Shared loading, empty, error, forbidden, dirty-confirmation, stale-row conflict | Online authoritative | No fabricated persisted identities | `AccountTypes:View/Create/Edit/Archive/Restore`, tenant/company scope | Existing collection responsive contract, EN/AR, RTL, keyboard row actions, visible NatureCode label | Account-specific columns and nature selector are domain fields |
| account-type-catalog | Mobile | `accounting/ledger-setup/account-types` | Review and maintain account classifications | Paginated list and shared form | P-001 | Reuse currency screen composition and remote boundary | `mobile-react/src/modules/accounting/currencies/presentation/screens/CurrenciesScreen.tsx` and `CurrencyForm.tsx` | Adapted | Grid Excluded, Table Deferred, Cards Required, Tree Excluded, Detail Deferred, Report Excluded, Import Excluded, Export Excluded, Chart Excluded | Loading, empty, retry, forbidden, validation, stale-row refetch | Online authoritative | Test fixtures use typed catalog contracts | Same permissions and company scope | Touch targets, RTL labels, screen-reader field labels, compact list | Mobile uses cards and a stacked form while keeping the same server rules |

## 3. Closest existing reference

| Reference | Exact path/screen | What is reused | What intentionally differs |
| --- | --- | --- | --- |
| Angular Currencies | `web-angular/src/app/modules/accounting/ledger-setup/pages/currencies-page/currencies-page.ts` | PageHeader, MyDataGrid, collection toolbar/footer, shared editor dialog, permission guards | Account Type columns and fixed NatureCode option list |
| Mobile Currencies | `mobile-react/src/modules/accounting/currencies/presentation/screens/CurrenciesScreen.tsx` | Query/use-case/repository boundary, cards, form and remote schemas | NatureCode is shown as bilingual accounting meaning |

## 4. Reuse and composition contract

| Need | Existing reusable component/source | Decision | Exact use or extension |
| --- | --- | --- | --- |
| Collection page | `web-angular` shared `MyDataGrid` and collection page pattern | Reuse | Feature owns only catalog data and callbacks |
| Editor dialog | Existing ledger setup editor/dialog pattern | Reuse | Add typed NatureCode selection and bilingual fields |
| Mobile list | CurrenciesScreen card/list composition | Reuse | Adapt labels and typed status |
| API criteria | Currency paged query contract | Reuse pattern | Use allow-listed search/sort fields |

## 5. Screen and workspace contract

| Surface | Required / Deferred / Excluded | Layout/workspace | Primary user actions |
| --- | --- | --- | --- |
| List/Grid/Table/Cards | Required | Shared collection surface | Search, sort, page, filter active/archived |
| Tree/Hierarchy | Excluded | N/A | N/A |
| Detail/View | Required | Editor dialog read state | Inspect labels, NatureCode, system flag |
| Create/Edit | Required | Shared form dialog | Create/edit labels and code, select fixed NatureCode |
| Report/Import/Export/Chart | Excluded | N/A | N/A |
| Lifecycle | Required | Row actions | Archive unused custom type and restore |

## 6. Typed transport and server criteria

| Concern | Exact contract |
| --- | --- |
| Typed request/response | `CreateAccountTypeDefinitionRequest`, `UpdateAccountTypeDefinitionRequest`, `AccountTypeDefinitionResponse`, `AccountTypeDefinitionLookupResponse` |
| Canonical routes | `GET/POST /api/v1/account-types`, `GET/PUT/DELETE /api/v1/account-types/{id}`, `GET /api/v1/account-types/lookup`, `POST /api/v1/account-types/{id}/restore` |
| Server search/filter/sort | `searchField` allow-list `all/code/nameAr/nameEn/natureCode`, operator allow-list, status `active/archived/all`, sort allow-list `code/nameAr/nameEn/natureCode/createdOn` |
| Paging/limits | Existing `PageResponse`, `PaginationRequest.MaxClientPageSize` |
| Domain errors / ProblemDetails | NotFound, DuplicateCode, CompanyContextRequired, InUse, SystemTypeImmutable, validation errors, stale RowVersion |
| Permission and tenant/company scope | `[TenantMember]`, explicit action permissions, EF tenant/company query filters, command scope check |
| Cross-module contract | N/A for this slice |
| Persistence/schema/migration | `AccountingDbContext.AccountTypeDefinitions`, `AccountTypeDefinitionConfiguration`, migration `20261221132855_AddDynamicAccountTypeCatalog` in `acc` schema |

### Permission Action Matrix

| Actor | Resource | User action | API endpoint / message | Exact permission | Scope | Read-only behavior | Web control + direct guard | Mobile control + direct guard | EN label | AR label | Denial test |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Accounting Administrator | Account Type | View | `GET /account-types`, `GET /account-types/{id}`, `GET /account-types/lookup` | `AccountTypes:View` | Tenant + company | Hides mutations | Page guard and action guard | Screen guard and action guard | View account types | عرض أنواع الحسابات | Controller reflection/authorization test |
| Accounting Administrator | Account Type | Create | `POST /account-types` | `AccountTypes:Create` | Tenant + company | No create control | Add action and server attribute | Add action and server attribute | Add account type | إضافة نوع حساب | Permission denial test |
| Accounting Administrator | Account Type | Edit | `PUT /account-types/{id}` | `AccountTypes:Edit` | Tenant + company | Read-only editor | Row edit and server attribute | Row edit and server attribute | Edit account type | تعديل نوع حساب | Permission denial and RowVersion test |
| Accounting Administrator | Account Type | Archive | `DELETE /account-types/{id}` | `AccountTypes:Archive` | Tenant + company | No archive control | Confirmation and server attribute | Confirmation and server attribute | Archive account type | أرشفة نوع حساب | Permission denial test |
| Accounting Administrator | Account Type | Restore | `POST /account-types/{id}/restore` | `AccountTypes:Restore` | Tenant + company | No restore control | Row restore and server attribute | Row restore and server attribute | Restore account type | استعادة نوع حساب | Permission denial test |

## 7. Create, edit, view, and lifecycle contract

| Journey/action | Entry state | User interaction | Server action/state change | Result/read-only behavior |
| --- | --- | --- | --- | --- |
| Create | Active catalog | Enter stable code, bilingual names, choose fixed NatureCode, save | Company-scoped insert under catalog lock | New row is returned with RowVersion |
| Edit | Active custom row | Change code or labels, keep NatureCode within fixed set, save | RowVersion checked, duplicate code rejected | Refresh row and show conflict on stale version |
| View/detail/preview | Active or archived row | Open row | Read through scoped query | System nature and lifecycle shown read-only |
| Archive/restore | Custom row | Confirm action | Archive rejects system types and referenced rows, restore clears deletion fields | Row action updates collection |

## 8. UX states, permissions, offline, and mock data

| Concern | Contract |
| --- | --- |
| Loading / empty / error / retry | Existing shared collection feedback and retry path |
| Permission / forbidden / read-only | API remains authoritative. UI hides unauthorized actions and preserves read-only viewing |
| Archived / locked | System rows are visible and immutable. Archived custom rows appear only in archived/all filters |
| Unsaved changes / destructive confirmation | Existing shared form dirty guard and confirmation dialog |
| Offline / stale / conflict | No offline writes. Stale RowVersion triggers conflict response and authoritative refetch |
| Mock data | Typed local fixtures only. No fake tenant/company or concurrency tokens in live flows |

## 9. Concurrency, transactions, and consistency

All mutations use the existing company catalog lock and `RowVersion` original-value check. Code uniqueness is tenant/company scoped. A failed write leaves the current row unchanged. Lookup and list queries refetch after mutation so account forms can consume the authoritative catalog.

## 10. i18n, RTL, accessibility, and responsive behavior

Translation ownership follows the accounting ledger setup scope in each client. Nature labels use bilingual translations keyed by the six fixed codes. Existing shared controls provide RTL, keyboard focus, visible validation errors, touch targets, and compact layout behavior. Mobile uses stacked fields and cards.

## 11. Vertical execution ledger (strict one-active-step gate)

| Order | Stage | Status | Entry gate | Required evidence / exit gate | Evidence path |
| ---: | --- | --- | --- | --- | --- |
| 1 | API | Verified | Boundary and fixed NatureCode decision approved | Typed contracts, handlers, permissions, applied migration and focused tests passed | `api/Modules/Accounting/ErpSystem.Modules.Accounting.*/*AccountType*` and `api/Modules/Accounting/ErpSystem.Modules.Accounting.Infrastructure/Migrations/20261221132855_AddDynamicAccountTypeCatalog.cs` |
| 2 | Web | Queued | API stage Verified and the master roadmap reaches Slice 5 | Preparatory API-backed catalog screen, translations, route and client tests are present. Activation remains gated by the Core GL roadmap. | `web-angular/src/app/modules/accounting/ledger-setup/pages/account-types-page/`, `web-angular/src/app/modules/accounting/ledger-setup/components/account-type-editor/`, `web-angular/src/app/modules/accounting/ledger-setup/services/ledger-setup-service.ts`, `web-angular/src/app/modules/accounting/ledger-setup/pages/account-types-page/account-types-page.spec.ts` |
| 3 | Mobile | Queued | Web stage Verified | API-backed review/edit screen and tests | `documentation/.../account-type-catalog-mobile.md` |
| 4 | Integrated live verification | Queued | API, Web, Mobile verified | Authenticated end-to-end catalog journey | `documentation/.../account-type-catalog-verification.md` |
| 5 | Documentation and closure | Queued | Integrated verification verified | Canonical docs, manifest, recipe | `documentation/.../generated/` |

**Next-step rule:** no sibling feature may become `Active` until this feature's Integrated live verification is `Verified` and Documentation and closure is `Closed`.

## Preparatory implementation note

The Angular catalog sources and automated checks were prepared on 2026-12-21 as an implementation head start. This does not advance the master roadmap active-step marker. Live mutation acceptance and the Mobile stage remain gated until the Core GL roadmap reaches Slice 5.

## 12. Verification contract

| Layer | Required evidence/test | Critical scenario | Result |
| --- | --- | --- | --- |
| Domain/Application | AccountTypeDefinition and command tests | Invalid NatureCode, system NatureCode immutability, duplicate code | Verified in focused API suite |
| API/transport | Controller contract tests | Routes and five permissions | Verified in focused API suite |
| Persistence/migration | EF migration and company query filter test | Table exists and rows are isolated by tenant/company | Applied and verified in API migration pass |
| Web | Catalog page test, type-check, lint, architecture check and production build | Preparatory screen loads the API-backed catalog, shows bilingual nature labels and composes shared collection controls. Mutation journey and live browser acceptance remain pending. | Queued |
| Mobile | Catalog screen tests | Cards, form validation and refetch | Pending |
| E2E/manual/live | Authenticated company journey | Company A cannot see Company B catalog | Pending |

## 13. Child exit gate

- [ ] Contract and pattern gate are complete.
- [x] API tests and applied migration are verified.
- [ ] Web stage is queued behind the Core GL active roadmap. Preparatory sources are present, but the vertical stage is not activated.
- [ ] Company isolation and permissions are verified.
- [ ] EN/AR, RTL, responsive and accessibility evidence is recorded.
- [ ] Integrated verification and documentation closure are complete.

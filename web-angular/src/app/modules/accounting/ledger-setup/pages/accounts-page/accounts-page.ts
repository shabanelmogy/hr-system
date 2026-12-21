import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { createScopedRead } from '../../../../../shared/data/public-api';
import {
  ActionButton,
  AppIcon,
  buildSplitTree,
  ConfirmationDialog,
  FeedbackState,
  getSplitTreeDescendantIds,
  MyDataGrid,
  OptionSelect,
  PageHeader,
  SplitTreeDetailTemplate,
  SplitTreeEmptyDetailTemplate,
  SplitTreeNodeBadgesTemplate,
  SplitTreeView,
  StatusBadge,
  type CollectionColumn,
  type CollectionSearchChange,
  type CollectionSource,
  type GridRowAction,
  type SplitTreeItemAccessors,
} from '../../../../../shared/ui/public-api';
import { FeedbackNotifications } from '../../../../../shared/ui/feedback/notifications.public-api';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { AccountEditor } from '../../components/account-editor/account-editor';
import {
  AccountTreeDetailPanel,
  type FlatAccountNode,
} from '../../components/account-tree-detail-panel/account-tree-detail-panel';
import { CoaImportDialog } from '../../components/coa-import-dialog/coa-import-dialog';
import { CoaOnboardingDialog } from '../../components/coa-onboarding-dialog/coa-onboarding-dialog';
import { accountingGrants, accountsAllowed, hasAccountingGrant } from '../../policy.public-api';
import { LedgerSetupService } from '../../services/ledger-setup-service';
import type {
  AccountItem,
  AccountLookup,
  AccountMutation,
  AccountTreeNode,
  ApplyCoaTemplateRequest,
  Currency,
  ImportAccountDiagnostic,
  ImportAccountRow,
} from '../../types/ledger-setup';
import { accountTypeAccent, ledgerSetupSliceCopy } from '../../types/ledger-setup-copy';

function extractServerError(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object') {
    const body = error.error as Record<string, unknown>;
    const diagnostics = body['diagnostics'];
    if (Array.isArray(diagnostics)) {
      const messages = diagnostics.flatMap((entry) => {
        if (!entry || typeof entry !== 'object') return [];
        const item = entry as Record<string, unknown>;
        const row =
          typeof item['rowNumber'] === 'number' ? `Row ${item['rowNumber']}` : 'Import row';
        const message = typeof item['message'] === 'string' ? item['message'].trim() : '';
        return message ? `${row}: ${message}` : [];
      });
      if (messages.length > 0) return messages.join(' | ');
    }
    const detail = body['detail'];
    if (typeof detail === 'string' && detail.trim()) return detail.trim();
    const message = body['message'];
    if (typeof message === 'string' && message.trim()) return message.trim();
    const title = body['title'];
    if (typeof title === 'string' && title.trim()) return title.trim();
  }
  return fallback;
}

function extractImportDiagnostics(error: unknown): readonly ImportAccountDiagnostic[] {
  if (!(error instanceof HttpErrorResponse) || !error.error || typeof error.error !== 'object') {
    return [];
  }
  const diagnostics = (error.error as Record<string, unknown>)['diagnostics'];
  if (!Array.isArray(diagnostics)) return [];
  return diagnostics.flatMap((entry): ImportAccountDiagnostic[] => {
    if (!entry || typeof entry !== 'object') return [];
    const item = entry as Record<string, unknown>;
    const rowNumber = item['rowNumber'];
    const message = item['message'];
    if (typeof rowNumber !== 'number' || rowNumber < 1 || typeof message !== 'string') return [];
    const trimmed = message.trim();
    if (!trimmed) return [];
    return [
      {
        rowNumber,
        code: typeof item['code'] === 'string' ? item['code'] : null,
        field: typeof item['field'] === 'string' ? item['field'] : null,
        message: trimmed,
      },
    ];
  });
}

function flattenAccountNodes(
  nodes: readonly AccountTreeNode[],
  parentAccountId: number | null = null,
): FlatAccountNode[] {
  const result: FlatAccountNode[] = [];
  for (const node of nodes) {
    result.push({
      id: node.id,
      parentAccountId,
      code: node.code,
      nameAr: node.nameAr,
      nameEn: node.nameEn,
      accountType: node.accountType,
      allowPosting: node.allowPosting,
    });
    if (node.children.length > 0) {
      result.push(...flattenAccountNodes(node.children, node.id));
    }
  }
  return result;
}

@Component({
  selector: 'erp-accounts-page',
  imports: [
    AccountEditor,
    AccountTreeDetailPanel,
    ActionButton,
    AppIcon,
    CoaImportDialog,
    CoaOnboardingDialog,
    ConfirmationDialog,
    FeedbackState,
    MyDataGrid,
    OptionSelect,
    PageHeader,
    SplitTreeDetailTemplate,
    SplitTreeEmptyDetailTemplate,
    SplitTreeNodeBadgesTemplate,
    SplitTreeView,
    StatusBadge,
    UiTextPipe,
  ],
  templateUrl: './accounts-page.html',
  styleUrl: './accounts-page.scss',
})
export class AccountsPage {
  private readonly router = inject(Router);
  private readonly service = inject(LedgerSetupService);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);
  private readonly notices = inject(FeedbackNotifications);
  private readonly actor = computed(() => this.auth.readIdentity());
  private detailRequestSeq = 0;

  readonly pageSizes = [10, 25, 50] as const;
  readonly view = signal<'tree' | 'grid'>('tree');
  readonly toolbar = signal(false);
  readonly pageNumber = signal(1);
  readonly pageSize = signal(25);
  readonly searchValue = signal('');
  readonly recordStatus = signal('active');

  readonly treeNodes = signal<readonly AccountTreeNode[]>([]);
  readonly treeLoading = signal(false);
  readonly treeError = signal('');

  readonly selectedTreeId = signal<number | null>(null);
  readonly selectedTreeDetail = signal<AccountItem | null>(null);
  readonly selectedTreeDetailLoading = signal(false);
  readonly selectedTreeDetailError = signal('');

  readonly accountLookups = signal<readonly AccountLookup[]>([]);
  readonly currencies = signal<readonly Currency[]>([]);

  readonly editorMode = signal<'add' | 'edit' | 'view' | null>(null);
  readonly editorParentId = signal<number | null>(null);
  readonly selectedItem = signal<AccountItem | null>(null);
  readonly selectedHasChildren = signal(false);
  readonly onboardingOpen = signal(false);
  readonly importOpen = signal(false);
  readonly confirmMode = signal<'archive' | 'restore' | null>(null);
  readonly pending = signal(false);
  readonly dialogError = signal('');
  readonly importDiagnostics = signal<readonly ImportAccountDiagnostic[]>([]);

  readonly copy = computed(() => ledgerSetupSliceCopy(this.locale.language()));
  readonly title = computed(() =>
    this.locale.translate('ledgerSetup.accounts.title', 'accounting'),
  );
  readonly canView = computed(() => accountsAllowed(this.actor()));
  readonly canCreate = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.createAccounts),
  );
  readonly canEdit = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.editAccounts),
  );
  readonly canArchive = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.archiveAccounts),
  );
  readonly canRestore = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.restoreAccounts),
  );

  readonly flatAccounts = computed<readonly FlatAccountNode[]>(() =>
    flattenAccountNodes(this.treeNodes()),
  );

  readonly rootAccountsCount = computed(
    () => this.flatAccounts().filter((a) => a.parentAccountId === null).length,
  );

  readonly postingAccountsCount = computed(
    () => this.flatAccounts().filter((a) => a.allowPosting).length,
  );

  readonly editorExcludedParentIds = computed<ReadonlySet<number>>(() => {
    const current = this.selectedItem();
    if (this.editorMode() !== 'edit' || !current) return new Set<number>();
    const excluded = new Set<number>([current.id]);
    const { byId } = buildSplitTree(this.flatAccounts(), {
      getId: (item) => item.id,
      getParentId: (item) => item.parentAccountId,
      getCode: (item) => item.code,
      getName: (item) => item.nameEn,
    });
    for (const id of getSplitTreeDescendantIds(byId, current.id)) {
      if (typeof id === 'number') excluded.add(id);
    }
    return excluded;
  });

  typeAccent(type: FlatAccountNode['accountType']): string {
    return accountTypeAccent(type);
  }

  readonly treeAccessors = computed<SplitTreeItemAccessors<FlatAccountNode>>(() => {
    const isAr = this.locale.language().toLowerCase().startsWith('ar');
    return {
      getId: (item) => item.id,
      getParentId: (item) => item.parentAccountId,
      getCode: (item) => item.code,
      getName: (item) => (isAr ? item.nameAr : item.nameEn),
      getSecondaryName: (item) => (isAr ? item.nameEn : item.nameAr),
      getIsLeafStyle: (item) => item.allowPosting,
      canAddChild: (item) => this.canCreate() && !item.allowPosting,
      canEdit: () => this.canEdit(),
      searchFilter: (item, term) =>
        item.code.toLowerCase().includes(term) ||
        item.nameAr.toLowerCase().includes(term) ||
        item.nameEn.toLowerCase().includes(term),
    };
  });

  readonly views = computed(
    () =>
      [
        {
          id: 'tree' as const,
          icon: 'tree' as const,
          label: this.locale.translate('ledgerSetup.accounts.views.tree', 'accounting'),
        },
        {
          id: 'grid' as const,
          icon: 'grid' as const,
          label: this.locale.translate('ledgerSetup.accounts.views.list', 'accounting'),
        },
      ] as const,
  );

  readonly recordOptions = computed(() => [
    {
      value: 'active',
      label: this.locale.translate('ledgerSetup.accounts.recordStatus.active', 'accounting'),
    },
    {
      value: 'archived',
      label: this.locale.translate('ledgerSetup.accounts.recordStatus.archived', 'accounting'),
    },
    {
      value: 'all',
      label: this.locale.translate('ledgerSetup.accounts.recordStatus.all', 'accounting'),
    },
  ]);

  readonly read = createScopedRead(
    computed(() => {
      const actor = this.actor();
      return actor
        ? {
            actor,
            pageNumber: this.pageNumber(),
            pageSize: this.pageSize(),
            search: this.searchValue(),
            recordStatus: this.recordStatus(),
          }
        : null;
    }),
    ({ actor }) => accountsAllowed(actor),
    (query) =>
      this.service.accounts({
        pageNumber: query.pageNumber,
        pageSize: query.pageSize,
        search: query.search,
        recordStatus: query.recordStatus,
      }),
  );

  readonly source = computed<CollectionSource<AccountItem>>(() => {
    const query = {
      scopeKey: `accounts:${this.actor()?.companyId ?? ''}`,
      criteriaKey: `${this.recordStatus()}|${this.searchValue()}`,
      pageIndex: this.pageNumber() - 1,
      pageSize: this.pageSize(),
    };
    const state = this.read.state();
    return state.kind === 'ready'
      ? {
          kind: 'ready',
          query,
          result: {
            query,
            rows: state.data.items,
            total: state.data.metaData.totalCount,
            hasNextPage: state.data.metaData.currentPage < state.data.metaData.totalPages,
          },
        }
      : { query, kind: state.kind };
  });

  readonly columns = computed<readonly CollectionColumn<AccountItem>[]>(() => [
    {
      key: 'code',
      header: this.locale.translate('ledgerSetup.fields.code', 'accounting'),
      value: (row) => row.code,
    },
    {
      key: 'nameEn',
      header: this.locale.translate('ledgerSetup.fields.nameEn', 'accounting'),
      value: (row) => row.nameEn,
    },
    {
      key: 'nameAr',
      header: this.locale.translate('ledgerSetup.fields.nameAr', 'accounting'),
      value: (row) => row.nameAr,
    },
    {
      key: 'accountType',
      header: this.copy().accounts.accountType,
      value: (row) => this.copy().accountTypes[row.accountType],
    },
    {
      key: 'allowPosting',
      header: this.locale.translate('ledgerSetup.fields.allowPosting', 'accounting'),
      value: (row) =>
        this.locale.translate(
          row.allowPosting ? 'ledgerSetup.boolean.yes' : 'ledgerSetup.boolean.no',
          'accounting',
        ),
    },
    {
      key: 'status',
      header: this.locale.translate('ledgerSetup.fields.status', 'accounting'),
      value: (row) =>
        this.locale.translate(
          row.isDeleted ? 'ledgerSetup.status.archived' : 'ledgerSetup.status.active',
          'accounting',
        ),
    },
  ]);

  readonly id = (row: AccountItem) => String(row.id);
  readonly label = (row: AccountItem) => `${row.code} — ${row.nameEn}`;

  readonly actions = (row: AccountItem): readonly GridRowAction[] => {
    const list: GridRowAction[] = [
      { id: 'view', label: this.locale.translate('actions.view'), icon: 'view' },
    ];
    if (this.canEdit() && !row.isDeleted) {
      list.push({ id: 'edit', label: this.locale.translate('actions.edit'), icon: 'edit' });
    }
    if (this.canCreate() && !row.isDeleted && !row.allowPosting) {
      list.push({
        id: 'addChild',
        label: this.locale.translate('ledgerSetup.accounts.actions.addChild', 'accounting'),
        icon: 'add',
      });
    }
    if (this.canArchive() && !row.isDeleted) {
      list.push({
        id: 'archive',
        label: this.locale.translate('actions.archive'),
        icon: 'archive',
        tone: 'danger',
      });
    }
    if (this.canRestore() && row.isDeleted) {
      list.push({
        id: 'restore',
        label: this.locale.translate('actions.restore'),
        icon: 'restore',
      });
    }
    return list;
  };

  constructor() {
    void Promise.all([
      this.locale.loadNamespace('core'),
      this.locale.loadNamespace('accounting'),
      this.locale.loadNamespace('hr-org-structure'),
    ]);
    if (this.canView()) {
      void this.refreshTreeAndLookups();
    }
  }

  async refreshAll(): Promise<void> {
    this.read.refresh();
    await this.refreshTreeAndLookups();
    const selectedId = this.selectedTreeId();
    if (selectedId !== null) {
      await this.loadSelectedDetail(selectedId);
    }
  }

  async refreshTreeAndLookups(): Promise<void> {
    this.treeLoading.set(true);
    this.treeError.set('');
    try {
      const [tree, lookups, currenciesPage] = await Promise.all([
        firstValueFrom(this.service.accountTree()),
        firstValueFrom(this.service.accountLookup()),
        firstValueFrom(
          this.service.currencies({ pageNumber: 1, pageSize: 100, recordStatus: 'active' }),
        ).catch(() => ({
          items: [] as readonly Currency[],
          metaData: { currentPage: 1, pageSize: 100, totalCount: 0, totalPages: 1 },
        })),
      ]);
      this.treeNodes.set(tree);
      this.accountLookups.set(lookups);
      this.currencies.set(currenciesPage.items);
    } catch {
      this.treeError.set(
        this.locale.translate('ledgerSetup.accounts.messages.treeFailed', 'accounting'),
      );
    } finally {
      this.treeLoading.set(false);
    }
  }

  chooseView(next: string): void {
    this.view.set(next === 'grid' ? 'grid' : 'tree');
  }

  changeSearch(event: CollectionSearchChange): void {
    if ('value' in event) {
      this.searchValue.set(event.value);
      this.pageNumber.set(1);
    }
  }

  onTreeSelectionChange(item: FlatAccountNode | null): void {
    if (!item) {
      this.detailRequestSeq++;
      this.selectedTreeId.set(null);
      this.selectedTreeDetail.set(null);
      this.selectedTreeDetailError.set('');
      this.selectedTreeDetailLoading.set(false);
      return;
    }
    this.selectedTreeId.set(item.id);
    void this.loadSelectedDetail(item.id);
  }

  async loadSelectedDetail(id: number): Promise<void> {
    const seq = ++this.detailRequestSeq;
    this.selectedTreeDetailLoading.set(true);
    this.selectedTreeDetailError.set('');
    try {
      const detail = await firstValueFrom(this.service.accountById(id));
      if (seq !== this.detailRequestSeq) return;
      this.selectedTreeDetail.set(detail);
    } catch {
      if (seq !== this.detailRequestSeq) return;
      this.selectedTreeDetail.set(null);
      this.selectedTreeDetailError.set(
        this.locale.translate('ledgerSetup.accounts.messages.detailFailed', 'accounting'),
      );
    } finally {
      if (seq === this.detailRequestSeq) {
        this.selectedTreeDetailLoading.set(false);
      }
    }
  }

  openAdd(parentId: number | null = null): void {
    this.dialogError.set('');
    this.selectedItem.set(null);
    this.selectedHasChildren.set(false);
    this.editorParentId.set(parentId);
    this.editorMode.set('add');
  }

  async openById(id: number, mode: 'view' | 'edit', hasChildren = false): Promise<void> {
    this.dialogError.set('');
    try {
      const detail = await firstValueFrom(this.service.accountById(id));
      this.selectedItem.set(detail);
      this.selectedHasChildren.set(hasChildren);
      this.editorParentId.set(detail.parentAccountId);
      this.editorMode.set(mode);
    } catch {
      this.notices.failure(
        this.locale.translate('ledgerSetup.accounts.messages.detailFailed', 'accounting'),
      );
    }
  }

  async openEditById(id: number): Promise<void> {
    const node = this.findTreeNode(this.treeNodes(), id);
    await this.openById(id, 'edit', (node?.children.length ?? 0) > 0);
  }

  async openLifecycleById(id: number, mode: 'archive' | 'restore'): Promise<void> {
    try {
      const detail = await firstValueFrom(this.service.accountById(id));
      this.selectedItem.set(detail);
      this.confirmMode.set(mode);
    } catch {
      this.notices.failure(
        this.locale.translate('ledgerSetup.accounts.messages.detailFailed', 'accounting'),
      );
    }
  }

  async actOnGridRow(row: AccountItem, actionId: string): Promise<void> {
    if (actionId === 'view') {
      await this.openById(row.id, 'view', false);
    } else if (actionId === 'edit') {
      await this.openEditById(row.id);
    } else if (actionId === 'addChild') {
      this.openAdd(row.id);
    } else if (actionId === 'archive' || actionId === 'restore') {
      this.selectedItem.set(row);
      this.confirmMode.set(actionId);
    }
  }

  private findTreeNode(nodes: readonly AccountTreeNode[], id: number): AccountTreeNode | null {
    for (const node of nodes) {
      if (node.id === id) return node;
      const found = this.findTreeNode(node.children, id);
      if (found) return found;
    }
    return null;
  }

  async saveAccount(payload: AccountMutation): Promise<void> {
    const mode = this.editorMode();
    if (!mode || mode === 'view' || this.pending()) return;
    this.pending.set(true);
    this.dialogError.set('');
    try {
      if (mode === 'add') {
        await firstValueFrom(this.service.createAccount(payload));
        this.notices.success(
          this.locale
            .translate('ledgerSetup.accounts.messages.created', 'accounting')
            .replace('{{code}}', payload.code),
        );
      } else {
        const current = this.selectedItem();
        if (!current) return;
        await firstValueFrom(this.service.updateAccount(current.id, payload));
        this.notices.success(
          this.locale
            .translate('ledgerSetup.accounts.messages.updated', 'accounting')
            .replace('{{code}}', payload.code),
        );
      }
      this.editorMode.set(null);
      await this.refreshAll();
    } catch (error: unknown) {
      if (error instanceof HttpErrorResponse && error.status === 409) {
        this.dialogError.set(
          this.locale.translate('ledgerSetup.accounts.messages.conflictReloaded', 'accounting'),
        );
        await this.refreshAll();
        return;
      }
      const fallback = this.locale.translate(
        mode === 'add'
          ? 'ledgerSetup.accounts.messages.createFailed'
          : 'ledgerSetup.accounts.messages.updateFailed',
        'accounting',
      );
      const message = extractServerError(error, fallback);
      this.dialogError.set(message);
      this.notices.failure(message);
    } finally {
      this.pending.set(false);
    }
  }

  async confirmLifecycle(): Promise<void> {
    const item = this.selectedItem();
    const mode = this.confirmMode();
    if (!item || !mode || this.pending()) return;
    this.pending.set(true);
    try {
      if (mode === 'archive') {
        await firstValueFrom(this.service.archiveAccount(item.id, item.rowVersion));
        this.notices.success(
          this.locale.translate('ledgerSetup.accounts.messages.archived', 'accounting'),
        );
        if (this.selectedTreeId() === item.id) {
          this.onTreeSelectionChange(null);
        }
      } else {
        await firstValueFrom(this.service.restoreAccount(item.id, item.rowVersion));
        this.notices.success(
          this.locale.translate('ledgerSetup.accounts.messages.restored', 'accounting'),
        );
      }
      this.confirmMode.set(null);
      await this.refreshAll();
    } catch (error: unknown) {
      const fallback = this.locale.translate(
        mode === 'archive'
          ? 'ledgerSetup.accounts.messages.archiveFailed'
          : 'ledgerSetup.accounts.messages.restoreFailed',
        'accounting',
      );
      this.notices.failure(extractServerError(error, fallback));
    } finally {
      this.pending.set(false);
    }
  }

  async applyTemplate(request: ApplyCoaTemplateRequest): Promise<void> {
    if (this.pending()) return;
    this.pending.set(true);
    this.dialogError.set('');
    try {
      const response = await firstValueFrom(this.service.applyCoaTemplate(request));
      this.onboardingOpen.set(false);
      this.notices.success(
        this.copy().onboarding.appliedSummary(
          response.accountsCreated,
          response.journalsCreated,
          response.mappingsCreated,
        ),
      );
      await this.refreshAll();
    } catch (error: unknown) {
      const message = extractServerError(error, this.copy().onboarding.applyFailed);
      this.dialogError.set(message);
      this.notices.failure(message);
    } finally {
      this.pending.set(false);
    }
  }

  async importRows(rows: readonly ImportAccountRow[]): Promise<void> {
    if (this.pending()) return;
    this.pending.set(true);
    this.dialogError.set('');
    try {
      const response = await firstValueFrom(this.service.importAccounts(rows));
      this.importOpen.set(false);
      this.importDiagnostics.set([]);
      this.notices.success(this.copy().importDialog.importedSummary(response.importedCount));
      await this.refreshAll();
    } catch (error: unknown) {
      const message = extractServerError(error, this.copy().importDialog.importFailed);
      this.importDiagnostics.set(extractImportDiagnostics(error));
      this.dialogError.set(message);
      this.notices.failure(message);
    } finally {
      this.pending.set(false);
    }
  }

  back(): void {
    void this.router.navigateByUrl('/finance/ledger-setup');
  }
}

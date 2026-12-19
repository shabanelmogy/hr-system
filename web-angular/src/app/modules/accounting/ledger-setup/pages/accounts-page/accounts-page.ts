import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { createScopedRead } from '../../../../../shared/data/public-api';
import {
  ActionButton,
  ConfirmationDialog,
  FeedbackState,
  MyDataGrid,
  OptionSelect,
  PageHeader,
  StatusBadge,
  SurfaceCard,
  TextField,
  type CollectionColumn,
  type CollectionSearchChange,
  type CollectionSource,
  type GridRowAction,
} from '../../../../../shared/ui/public-api';
import { FeedbackNotifications } from '../../../../../shared/ui/feedback/notifications.public-api';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { AccountEditor } from '../../components/account-editor/account-editor';
import { CoaImportDialog } from '../../components/coa-import-dialog/coa-import-dialog';
import { CoaOnboardingDialog } from '../../components/coa-onboarding-dialog/coa-onboarding-dialog';
import { LedgerSetupNav } from '../../components/ledger-setup-nav/ledger-setup-nav';
import { accountingGrants, accountsAllowed, hasAccountingGrant } from '../../policy.public-api';
import { LedgerSetupService } from '../../services/ledger-setup-service';
import type {
  AccountItem,
  AccountLookup,
  AccountMutation,
  AccountTreeNode,
  ApplyCoaTemplateRequest,
  Currency,
  ImportAccountRow,
} from '../../types/ledger-setup';
import { ledgerSetupSliceCopy } from '../../types/ledger-setup-copy';

interface FlatTreeRow {
  readonly node: AccountTreeNode;
  readonly depth: number;
  readonly hasChildren: boolean;
  readonly expanded: boolean;
}

@Component({
  selector: 'erp-accounts-page',
  imports: [
    AccountEditor,
    ActionButton,
    CoaImportDialog,
    CoaOnboardingDialog,
    ConfirmationDialog,
    FeedbackState,
    LedgerSetupNav,
    MyDataGrid,
    OptionSelect,
    PageHeader,
    StatusBadge,
    SurfaceCard,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './accounts-page.html',
  styleUrl: './accounts-page.scss',
})
export class AccountsPage {
  private readonly service = inject(LedgerSetupService);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);
  private readonly notices = inject(FeedbackNotifications);
  private readonly actor = computed(() => this.auth.readIdentity());

  readonly pageSizes = [10, 25, 50] as const;
  readonly view = signal<'tree' | 'grid'>('tree');
  readonly pageNumber = signal(1);
  readonly pageSize = signal(25);
  readonly searchValue = signal('');
  readonly treeSearch = signal('');
  readonly recordStatus = signal('active');

  readonly treeNodes = signal<readonly AccountTreeNode[]>([]);
  readonly treeLoading = signal(false);
  readonly treeError = signal('');
  readonly expandedIds = signal<ReadonlySet<number>>(new Set<number>());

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

  readonly views = computed(
    () =>
      [
        {
          id: 'tree' as const,
          icon: 'cards' as const,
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

  readonly flatTreeRows = computed<readonly FlatTreeRow[]>(() => {
    const query = this.treeSearch().trim().toLowerCase();
    const expanded = this.expandedIds();
    const rows: FlatTreeRow[] = [];

    const matchesSelfOrChild = (node: AccountTreeNode): boolean => {
      if (!query) return true;
      if (
        node.code.toLowerCase().includes(query) ||
        node.nameAr.toLowerCase().includes(query) ||
        node.nameEn.toLowerCase().includes(query)
      ) {
        return true;
      }
      return node.children.some(matchesSelfOrChild);
    };

    const visit = (node: AccountTreeNode, depth: number): void => {
      if (!matchesSelfOrChild(node)) return;
      const hasChildren = node.children.length > 0;
      const isExpanded = query.length > 0 || expanded.has(node.id);
      rows.push({ node, depth, hasChildren, expanded: isExpanded });
      if (hasChildren && isExpanded) {
        for (const child of node.children) {
          visit(child, depth + 1);
        }
      }
    };

    for (const root of this.treeNodes()) {
      visit(root, 0);
    }
    return rows;
  });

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
    void Promise.all([this.locale.loadNamespace('core'), this.locale.loadNamespace('accounting')]);
    if (this.canView()) {
      void this.refreshTreeAndLookups();
    }
  }

  async refreshAll(): Promise<void> {
    this.read.refresh();
    await this.refreshTreeAndLookups();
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
      if (this.expandedIds().size === 0 && tree.length > 0) {
        this.expandedIds.set(new Set(tree.map((root) => root.id)));
      }
    } catch {
      this.treeError.set(
        this.locale.translate('ledgerSetup.accounts.messages.treeFailed', 'accounting'),
      );
    } finally {
      this.treeLoading.set(false);
    }
  }

  localizedName(nameAr: string, nameEn: string): string {
    return this.locale.language().toLowerCase().startsWith('ar') ? nameAr : nameEn;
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

  toggleExpand(id: number): void {
    const next = new Set(this.expandedIds());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.expandedIds.set(next);
  }

  expandAll(): void {
    const ids = new Set<number>();
    const collect = (nodes: readonly AccountTreeNode[]) => {
      for (const node of nodes) {
        if (node.children.length > 0) {
          ids.add(node.id);
          collect(node.children);
        }
      }
    };
    collect(this.treeNodes());
    this.expandedIds.set(ids);
  }

  collapseAll(): void {
    this.expandedIds.set(new Set());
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

  async actOnGridRow(row: AccountItem, actionId: string): Promise<void> {
    if (actionId === 'view') {
      await this.openById(row.id, 'view', false);
    } else if (actionId === 'edit') {
      const node = this.findTreeNode(this.treeNodes(), row.id);
      await this.openById(row.id, 'edit', (node?.children.length ?? 0) > 0);
    } else if (actionId === 'addChild') {
      this.openAdd(row.id);
    } else if (actionId === 'archive' || actionId === 'restore') {
      this.selectedItem.set(row);
      this.confirmMode.set(actionId);
    }
  }

  async archiveFromTree(node: AccountTreeNode): Promise<void> {
    try {
      const detail = await firstValueFrom(this.service.accountById(node.id));
      this.selectedItem.set(detail);
      this.confirmMode.set('archive');
    } catch {
      this.notices.failure(
        this.locale.translate('ledgerSetup.accounts.messages.detailFailed', 'accounting'),
      );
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
      const message = this.locale.translate(
        mode === 'add'
          ? 'ledgerSetup.accounts.messages.createFailed'
          : 'ledgerSetup.accounts.messages.updateFailed',
        'accounting',
      );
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
      } else {
        await firstValueFrom(this.service.restoreAccount(item.id, item.rowVersion));
        this.notices.success(
          this.locale.translate('ledgerSetup.accounts.messages.restored', 'accounting'),
        );
      }
      this.confirmMode.set(null);
      await this.refreshAll();
    } catch {
      this.notices.failure(
        this.locale.translate(
          mode === 'archive'
            ? 'ledgerSetup.accounts.messages.archiveFailed'
            : 'ledgerSetup.accounts.messages.restoreFailed',
          'accounting',
        ),
      );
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
    } catch {
      const message = this.copy().onboarding.applyFailed;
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
      this.notices.success(this.copy().importDialog.importedSummary(response.importedCount));
      await this.refreshAll();
    } catch {
      const message = this.copy().importDialog.importFailed;
      this.dialogError.set(message);
      this.notices.failure(message);
    } finally {
      this.pending.set(false);
    }
  }
}

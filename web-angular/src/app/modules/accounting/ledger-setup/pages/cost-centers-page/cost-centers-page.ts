import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom, fromEvent, takeUntil } from 'rxjs';
import { createScopedRead } from '../../../../../shared/data/public-api';
import {
  AppIcon,
  CardList,
  CollectionCardFooter,
  CollectionCardHeader,
  CollectionCardTemplate,
  ConfirmationDialog,
  MyDataGrid,
  OptionSelect,
  PageHeader,
  RowActions,
  SplitTreeDetailTemplate,
  SplitTreeEmptyDetailTemplate,
  SplitTreeView,
  type CollectionColumn,
  type CollectionSearchChange,
  type CollectionSource,
  type GridRowAction,
  type SplitTreeItemAccessors,
} from '../../../../../shared/ui/public-api';
import { FeedbackNotifications } from '../../../../../shared/ui/feedback/notifications.public-api';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { accountingGrants, costCentersAllowed, hasAccountingGrant } from '../../policy.public-api';
import { CostCenterEditor } from '../../components/cost-center-editor/cost-center-editor';
import { CostCenterMoveDialog } from '../../components/cost-center-move-dialog/cost-center-move-dialog';
import { CostCenterTreeDetailPanel } from '../../components/cost-center-tree-detail-panel/cost-center-tree-detail-panel';
import { LedgerSetupService } from '../../services/ledger-setup-service';
import type { CostCenter, CostCenterMutation } from '../../types/ledger-setup';

@Component({
  selector: 'erp-cost-centers-page',
  imports: [
    AppIcon,
    CardList,
    CollectionCardFooter,
    CollectionCardHeader,
    CollectionCardTemplate,
    ConfirmationDialog,
    CostCenterEditor,
    CostCenterMoveDialog,
    CostCenterTreeDetailPanel,
    MyDataGrid,
    NgTemplateOutlet,
    OptionSelect,
    PageHeader,
    RowActions,
    SplitTreeDetailTemplate,
    SplitTreeEmptyDetailTemplate,
    SplitTreeView,
    UiTextPipe,
  ],
  templateUrl: './cost-centers-page.html',
  styleUrl: './cost-centers-page.scss',
})
export class CostCentersPage {
  private readonly router = inject(Router);
  private readonly service = inject(LedgerSetupService);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);
  private readonly notices = inject(FeedbackNotifications);
  private readonly destroyRef = inject(DestroyRef);
  private readonly lifetime = new AbortController();
  private readonly actor = computed(() => this.auth.readIdentity());

  readonly pageSizes = [5, 10, 25, 50] as const;
  readonly view = signal<'tree' | 'grid' | 'cards'>('tree');
  readonly toolbar = signal(false);
  readonly pageNumber = signal(1);
  readonly pageSize = signal(10);
  readonly searchValue = signal('');
  readonly recordStatus = signal('active');

  readonly selectedTreeId = signal<number | null>(null);
  readonly editorMode = signal<'add' | 'edit' | 'view' | null>(null);
  readonly editorInitialParentId = signal<number | null>(null);
  readonly moveTarget = signal<CostCenter | null>(null);
  readonly moveError = signal('');
  readonly confirmMode = signal<'archive' | 'restore' | null>(null);
  readonly selected = signal<CostCenter | null>(null);
  readonly pending = signal(false);
  readonly error = signal('');

  readonly read = createScopedRead(
    computed(() => {
      const actor = this.actor();
      if (!actor) return null;
      const isTree = this.view() === 'tree';
      return {
        actor,
        pageNumber: isTree ? 1 : this.pageNumber(),
        pageSize: isTree ? 500 : this.pageSize(),
        search: isTree ? '' : this.searchValue(),
        recordStatus: this.recordStatus(),
      };
    }),
    ({ actor }) => costCentersAllowed(actor),
    (q) =>
      this.service.costCenters({
        pageNumber: q.pageNumber,
        pageSize: q.pageSize,
        search: q.search,
        recordStatus: q.recordStatus,
      }),
  );

  readonly lookupRead = createScopedRead(
    this.actor,
    (actor) => costCentersAllowed(actor),
    () => this.service.costCenterLookup(),
  );

  readonly parents = computed(() => {
    const s = this.lookupRead.state();
    return s.kind === 'ready' ? s.data : [];
  });

  readonly treeItems = computed<readonly CostCenter[]>(() => {
    const s = this.read.state();
    return s.kind === 'ready' ? s.data.items : [];
  });

  readonly treeLoading = computed(() => {
    const kind = this.read.state().kind;
    return kind === 'loading';
  });

  readonly treeError = computed(() =>
    this.read.state().kind === 'error' ? this.locale.translate('errorDialog.message') : '',
  );

  readonly activeCount = computed(() => this.treeItems().filter((x) => !x.isDeleted).length);
  readonly rootCount = computed(
    () => this.treeItems().filter((x) => !x.isDeleted && x.parentCostCenterId === null).length,
  );

  readonly treeAccessors = computed<SplitTreeItemAccessors<CostCenter>>(() => {
    const isAr = this.locale.language().toLowerCase().startsWith('ar');
    return {
      getId: (item) => item.id,
      getParentId: (item) => item.parentCostCenterId,
      getCode: (item) => item.code,
      getName: (item) => (isAr ? item.nameAr : item.nameEn),
      getSecondaryName: (item) => (isAr ? item.nameEn : item.nameAr),
      getIsDeleted: (item) => item.isDeleted,
      canAddChild: (item) => this.canCreate() && !item.isDeleted,
      canMove: (item) => this.canEdit() && !item.isDeleted,
      canEdit: (item) => this.canEdit() && !item.isDeleted,
      searchFilter: (item, term) =>
        item.code.toLowerCase().includes(term) ||
        item.nameAr.toLowerCase().includes(term) ||
        item.nameEn.toLowerCase().includes(term),
    };
  });

  readonly canCreate = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.createCostCenters),
  );
  readonly canEdit = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.editCostCenters),
  );
  readonly canArchive = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.archiveCostCenters),
  );
  readonly canRestore = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.restoreCostCenters),
  );

  readonly views = computed(
    () =>
      [
        {
          id: 'tree' as const,
          icon: 'tree' as const,
          label: this.locale.translate(
            'organizationalStructure.costCenterTree.costCentersTree',
            'hr-org-structure',
          ),
        },
        { id: 'grid' as const, icon: 'grid' as const, label: this.locale.translate('views.grid') },
        {
          id: 'cards' as const,
          icon: 'cards' as const,
          label: this.locale.translate('views.cards'),
        },
      ] as const,
  );
  readonly recordOptions = computed(() => [
    {
      value: 'active',
      label: this.locale.translate('fiscalYears.recordStatus.active', 'accounting'),
    },
    {
      value: 'archived',
      label: this.locale.translate('fiscalYears.recordStatus.archived', 'accounting'),
    },
    { value: 'all', label: this.locale.translate('fiscalYears.recordStatus.all', 'accounting') },
  ]);

  readonly source = computed<CollectionSource<CostCenter>>(() => {
    const query = {
      scopeKey: `cost-centers:${this.actor()?.companyId ?? ''}`,
      criteriaKey: JSON.stringify({ s: this.searchValue(), r: this.recordStatus() }),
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

  readonly columns = computed<readonly CollectionColumn<CostCenter>[]>(() => [
    {
      key: 'code',
      header: this.locale.translate('fiscalYears.fields.code', 'accounting'),
      value: (r) => r.code,
    },
    {
      key: 'name',
      header: this.locale.translate(
        this.locale.language().startsWith('ar') ? 'general.nameAr' : 'general.nameEn',
      ),
      value: (r) => (this.locale.language().startsWith('ar') ? r.nameAr : r.nameEn),
    },
    {
      key: 'parent',
      header: this.locale.translate(
        'organizationalStructure.costCenterTree.companyRoot',
        'hr-org-structure',
      ),
      value: (r) =>
        (this.locale.language().startsWith('ar') ? r.parentNameAr : r.parentNameEn) ?? '—',
    },
  ]);

  readonly id = (row: CostCenter) => String(row.id);
  readonly label = (row: CostCenter) => row.code;

  readonly actions = (row: CostCenter): readonly GridRowAction[] => {
    const list: GridRowAction[] = [
      { id: 'view', label: this.locale.translate('actions.view'), icon: 'view' },
    ];
    if (row.isDeleted) {
      if (this.canRestore()) {
        list.push({
          id: 'restore',
          label: this.locale.translate('actions.restore'),
          icon: 'restore',
          tone: 'success',
        });
      }
      return list;
    }
    if (this.canEdit()) {
      list.push({ id: 'edit', label: this.locale.translate('actions.edit'), icon: 'edit' });
    }
    if (this.canArchive()) {
      list.push({
        id: 'archive',
        label: this.locale.translate('actions.archive'),
        icon: 'archive',
        tone: 'danger',
      });
    }
    return list;
  };

  constructor() {
    this.destroyRef.onDestroy(() => this.lifetime.abort());
    void Promise.all([
      this.locale.loadNamespace('core'),
      this.locale.loadNamespace('accounting'),
      this.locale.loadNamespace('hr-org-structure'),
    ]);
  }

  title(): string {
    return this.locale.translate(
      'organizationalStructure.resources.cost-centers',
      'hr-org-structure',
    );
  }

  chooseView(next: string): void {
    if (next === 'tree' || next === 'grid' || next === 'cards') this.view.set(next);
  }

  changeSearch(change: CollectionSearchChange): void {
    if ('value' in change) {
      this.searchValue.set(change.value.trim());
      this.pageNumber.set(1);
    }
  }

  openAdd(parentId: number | null = null): void {
    this.selected.set(null);
    this.editorInitialParentId.set(parentId);
    this.error.set('');
    this.editorMode.set('add');
  }

  openMove(row: CostCenter): void {
    this.moveError.set('');
    this.moveTarget.set(row);
  }

  act(row: CostCenter, action: string): void {
    this.selected.set(row);
    this.error.set('');
    if (action === 'view' || action === 'edit') {
      this.editorInitialParentId.set(null);
      this.editorMode.set(action);
    } else if (action === 'archive' || action === 'restore') {
      this.confirmMode.set(action);
    }
  }

  closeEditor(): void {
    this.editorMode.set(null);
    this.editorInitialParentId.set(null);
    this.selected.set(null);
    this.error.set('');
  }

  async save(body: CostCenterMutation): Promise<void> {
    this.pending.set(true);
    this.error.set('');
    try {
      const current = this.selected();
      if (this.editorMode() === 'edit' && current) {
        await firstValueFrom(
          this.service
            .updateCostCenter(current.id, body)
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
      } else {
        await firstValueFrom(
          this.service
            .createCostCenter(body)
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
      }
      this.notices.success('messages.saved', 'core');
      this.closeEditor();
      this.read.refresh();
      this.lookupRead.refresh();
    } catch {
      this.error.set(this.locale.translate('errorDialog.message'));
      this.notices.failure('errorDialog.message');
    } finally {
      this.pending.set(false);
    }
  }

  async confirmMove(newParentId: number | null): Promise<void> {
    const row = this.moveTarget();
    if (!row || this.pending()) return;
    this.pending.set(true);
    this.moveError.set('');
    try {
      await firstValueFrom(
        this.service
          .updateCostCenter(row.id, {
            code: row.code,
            nameEn: row.nameEn,
            nameAr: row.nameAr,
            descriptionEn: row.descriptionEn,
            descriptionAr: row.descriptionAr,
            parentCostCenterId: newParentId,
          })
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.notices.success('messages.saved', 'core');
      this.moveTarget.set(null);
      this.read.refresh();
      this.lookupRead.refresh();
    } catch {
      this.moveError.set(this.locale.translate('errorDialog.message'));
      this.notices.failure('errorDialog.message');
    } finally {
      this.pending.set(false);
    }
  }

  async confirm(): Promise<void> {
    const row = this.selected();
    const mode = this.confirmMode();
    if (!row || !mode) return;
    this.pending.set(true);
    try {
      if (mode === 'archive') {
        await firstValueFrom(
          this.service
            .archiveCostCenter(row.id)
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
      } else {
        await firstValueFrom(
          this.service
            .restoreCostCenter(row.id)
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
      }
      this.notices.success('messages.saved', 'core');
      this.confirmMode.set(null);
      this.selected.set(null);
      this.read.refresh();
      this.lookupRead.refresh();
    } catch {
      this.notices.failure('errorDialog.message');
    } finally {
      this.pending.set(false);
    }
  }

  back(): void {
    void this.router.navigateByUrl('/finance/ledger-setup');
  }
}

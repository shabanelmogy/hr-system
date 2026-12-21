import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { CommandFailure } from '../../../../../shared/data/public-api';
import {
  ActionButton,
  AppIcon,
  CollectionCell,
  CollectionColumnPipe,
  CollectionEmptyTemplate,
  ContentTabs,
  createLocalCollection,
  FeedbackState,
  MyDataGrid,
  OptionSelect,
  PageHeader,
  StatusBadge,
  type CollectionColumn,
  type CollectionSearch,
  type CollectionSearchChange,
  type ContentTab,
  type GridRowAction,
} from '../../../../../shared/ui/public-api';
import { FeedbackNotifications } from '../../../../../shared/ui/feedback/notifications.public-api';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import {
  accountDeterminationAllowed,
  accountingGrants,
  accountMappingsAllowed,
  hasAccountingGrant,
  postingProfilesAllowed,
} from '../../policy.public-api';
import { AccountMappingEditor } from '../../components/account-mapping-editor/account-mapping-editor';
import { PostingProfileEditor } from '../../components/posting-profile-editor/posting-profile-editor';
import { AccountResolutionPreviewDialog } from '../../components/account-resolution-preview-dialog/account-resolution-preview-dialog';
import { LedgerSetupService } from '../../services/ledger-setup-service';
import {
  standardAccountPurposes,
  type AccountLookup,
  type AccountMappingItem,
  type AccountMappingMutation,
  type BookItem,
  type PostingProfileItem,
  type PostingProfileMutation,
  type ResolveAccountPreviewRequest,
  type ResolveAccountPreviewResult,
} from '../../types/ledger-setup';
import { ledgerSetupSliceCopy, type LedgerSetupSliceCopy } from '../../types/ledger-setup-copy';
import {
  accountDisplayLabel,
  bookDisplayLabel,
  purposeDisplayLabel,
} from '../../utils/account-determination-helpers';

type DeterminationTab = 'mappings' | 'profiles';

function extractErrorMessage(
  error: unknown,
  fallback: string,
  ad: LedgerSetupSliceCopy['accountDetermination'],
): string {
  if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object') {
    const body = error.error as Record<string, unknown>;
    for (const key of ['detail', 'message', 'title'] as const) {
      const value = body[key];
      if (typeof value === 'string' && value.trim()) return value.trim();
    }
  }
  if (error instanceof CommandFailure) {
    for (const code of error.codes) {
      switch (code) {
        case 'Accounting.Account.NotPostable':
          return ad.accountNotPostable;
        case 'Accounting.Book.InvalidReference':
          return ad.invalidBook;
        case 'Accounting.AccountMapping.Overlap':
          return ad.mappingOverlap;
        case 'Accounting.PostingProfile.VersionConflict':
          return ad.profileVersionConflict;
      }
    }
    const firstFieldError = Object.values(error.fieldErrors).find((v) => v.trim().length > 0);
    if (firstFieldError) return firstFieldError;
  }
  return fallback;
}

function failureStatus(error: unknown): number {
  if (error instanceof CommandFailure) return error.status ?? 0;
  if (error instanceof HttpErrorResponse) return error.status;
  return 0;
}

@Component({
  selector: 'erp-account-determination-page',
  imports: [
    AccountMappingEditor,
    AccountResolutionPreviewDialog,
    ActionButton,
    AppIcon,
    CollectionCell,
    CollectionColumnPipe,
    CollectionEmptyTemplate,
    ContentTabs,
    FeedbackState,
    MyDataGrid,
    OptionSelect,
    PageHeader,
    PostingProfileEditor,
    StatusBadge,
    UiTextPipe,
  ],
  templateUrl: './account-determination-page.html',
  styleUrl: './account-determination-page.scss',
})
export class AccountDeterminationPage {
  private readonly router = inject(Router);
  private readonly service = inject(LedgerSetupService);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);
  private readonly notices = inject(FeedbackNotifications);
  private readonly destroyRef = inject(DestroyRef);
  private readonly lifetime = new AbortController();

  private readonly actor = computed(() => this.auth.readIdentity());

  // The local adapter starts with the first size. MyDataGrid displays its standard sorted options.
  private readonly pageSizes = [10, 5, 25, 50] as const;
  readonly loading = signal(false);
  readonly loadError = signal('');
  readonly pending = signal(false);
  readonly selectedTab = signal<DeterminationTab>('mappings');

  readonly books = signal<readonly BookItem[]>([]);
  readonly accounts = signal<readonly AccountLookup[]>([]);
  readonly mappings = signal<readonly AccountMappingItem[]>([]);
  readonly profiles = signal<readonly PostingProfileItem[]>([]);

  readonly mappingSearch = signal('');
  readonly mappingBookFilter = signal('all');
  readonly mappingPurposeFilter = signal('all');
  readonly mappingToolbar = signal(false);

  readonly profileSearch = signal('');
  readonly profileBookFilter = signal('all');
  readonly profilePurposeFilter = signal('all');
  readonly profileToolbar = signal(false);

  readonly mappingEditorMode = signal<'add' | 'edit' | 'view' | null>(null);
  readonly selectedMapping = signal<AccountMappingItem | null>(null);
  readonly mappingError = signal('');

  readonly profileEditorMode = signal<'add' | 'edit' | 'view' | null>(null);
  readonly selectedProfile = signal<PostingProfileItem | null>(null);
  readonly profileError = signal('');

  readonly previewOpen = signal(false);
  readonly previewPending = signal(false);
  readonly previewResult = signal<ResolveAccountPreviewResult | null>(null);
  readonly previewError = signal('');

  readonly copy = computed(() => ledgerSetupSliceCopy(this.locale.language()));
  readonly isArabic = computed(() => this.locale.language().toLowerCase().startsWith('ar'));
  readonly isReadOnly = computed(() => Boolean(this.actor()?.tenantReadOnly));

  readonly canAccess = computed(() => accountDeterminationAllowed(this.actor()));
  readonly canViewMappings = computed(() => accountMappingsAllowed(this.actor()));
  readonly canCreateMappings = computed(
    () =>
      !this.isReadOnly() &&
      hasAccountingGrant(this.actor(), accountingGrants.createAccountMappings),
  );
  readonly canEditMappings = computed(
    () =>
      !this.isReadOnly() && hasAccountingGrant(this.actor(), accountingGrants.editAccountMappings),
  );

  readonly canViewProfiles = computed(() => postingProfilesAllowed(this.actor()));
  readonly canCreateProfiles = computed(
    () =>
      !this.isReadOnly() &&
      hasAccountingGrant(this.actor(), accountingGrants.createPostingProfiles),
  );
  readonly canEditProfiles = computed(
    () =>
      !this.isReadOnly() && hasAccountingGrant(this.actor(), accountingGrants.editPostingProfiles),
  );
  readonly canResolve = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.resolvePostingProfiles),
  );

  readonly tabs = computed<readonly ContentTab[]>(() => {
    const ad = this.copy().accountDetermination;
    const list: ContentTab[] = [];
    if (this.canViewMappings()) {
      list.push({ id: 'mappings', label: `${ad.tabMappings} (${this.mappings().length})` });
    }
    if (this.canViewProfiles()) {
      list.push({ id: 'profiles', label: `${ad.tabProfiles} (${this.profiles().length})` });
    }
    return list;
  });

  readonly activeTab = computed<DeterminationTab>(() => {
    const tabs = this.tabs();
    if (tabs.some((tab) => tab.id === this.selectedTab())) {
      return this.selectedTab();
    }
    return tabs[0]?.id === 'profiles' ? 'profiles' : 'mappings';
  });

  readonly primaryHeaderAction = computed(() => {
    if (!this.canAccess() || this.loading() || this.loadError()) return null;
    const ad = this.copy().accountDetermination;
    if (this.activeTab() === 'mappings' && this.canCreateMappings()) {
      return { label: ad.addMapping, icon: 'add' as const };
    }
    if (this.activeTab() === 'profiles' && this.canCreateProfiles()) {
      return { label: ad.addProfile, icon: 'add' as const };
    }
    return null;
  });

  readonly bookFilterOptions = computed(() => [
    { value: 'all', label: this.copy().accountDetermination.allBooks },
    ...this.books()
      .filter((b) => !b.isDeleted)
      .map((book) => ({ value: String(book.id), label: bookDisplayLabel(book, this.isArabic()) })),
  ]);

  readonly purposeFilterOptions = computed(() => {
    const codes = new Set<string>(standardAccountPurposes);
    for (const item of this.mappings()) codes.add(item.purposeCode);
    for (const item of this.profiles()) codes.add(item.purposeCode);
    return [
      { value: 'all', label: this.copy().accountDetermination.allPurposes },
      ...[...codes].map((code) => ({
        value: code,
        label: `${purposeDisplayLabel(code, this.copy())} (${code})`,
      })),
    ];
  });

  readonly filteredMappings = computed(() => {
    const bookFilter = this.mappingBookFilter();
    const purposeFilter = this.mappingPurposeFilter();
    const term = this.mappingSearch().trim().toLowerCase();
    return this.mappings().filter((item) => {
      if (bookFilter !== 'all' && String(item.bookId) !== bookFilter) return false;
      if (purposeFilter !== 'all' && item.purposeCode !== purposeFilter) return false;
      if (!term) return true;
      const purposeLabel = this.purposeLabel(item.purposeCode).toLowerCase();
      const accountLabel = this.accountLabel(item.accountId).toLowerCase();
      const bookLabel = this.bookLabel(item.bookId).toLowerCase();
      return (
        item.purposeCode.toLowerCase().includes(term) ||
        purposeLabel.includes(term) ||
        accountLabel.includes(term) ||
        bookLabel.includes(term)
      );
    });
  });

  readonly filteredProfiles = computed(() => {
    const bookFilter = this.profileBookFilter();
    const purposeFilter = this.profilePurposeFilter();
    const term = this.profileSearch().trim().toLowerCase();
    return this.profiles().filter((item) => {
      if (bookFilter !== 'all' && String(item.bookId) !== bookFilter) return false;
      if (purposeFilter !== 'all' && item.purposeCode !== purposeFilter) return false;
      if (!term) return true;
      const purposeLabel = this.purposeLabel(item.purposeCode).toLowerCase();
      const accountLabel = this.accountLabel(item.accountId).toLowerCase();
      const bookLabel = this.bookLabel(item.bookId).toLowerCase();
      return (
        item.code.toLowerCase().includes(term) ||
        item.nameEn.toLowerCase().includes(term) ||
        item.nameAr.toLowerCase().includes(term) ||
        item.purposeCode.toLowerCase().includes(term) ||
        purposeLabel.includes(term) ||
        accountLabel.includes(term) ||
        bookLabel.includes(term)
      );
    });
  });

  readonly mappingCollection = createLocalCollection<AccountMappingItem>({
    rows: this.filteredMappings,
    scopeKey: () => `account-mappings:${this.actor()?.companyId ?? ''}:${this.locale.language()}`,
    pageSizes: this.pageSizes,
    sortValues: {
      purpose: (r) => r.purposeCode,
      book: (r) => this.bookLabel(r.bookId),
      account: (r) => this.accountLabel(r.accountId),
      effectiveRange: (r) => r.effectiveFrom,
    },
  });

  readonly profileCollection = createLocalCollection<PostingProfileItem>({
    rows: this.filteredProfiles,
    scopeKey: () => `posting-profiles:${this.actor()?.companyId ?? ''}:${this.locale.language()}`,
    pageSizes: this.pageSizes,
    sortValues: {
      code: (r) => r.code,
      name: (r) => (this.isArabic() ? r.nameAr : r.nameEn),
      purpose: (r) => r.purposeCode,
      account: (r) => this.accountLabel(r.accountId),
      priority: (r) => r.priority,
      version: (r) => r.version,
      effectiveRange: (r) => r.effectiveFrom,
    },
  });

  readonly mappingSearchConfig = computed<CollectionSearch>(() => ({
    value: this.mappingSearch(),
    placeholder: this.copy().accountDetermination.searchPlaceholder,
    maxLength: 200,
  }));

  readonly profileSearchConfig = computed<CollectionSearch>(() => ({
    value: this.profileSearch(),
    placeholder: this.copy().accountDetermination.searchPlaceholder,
    maxLength: 200,
  }));

  readonly mappingColumns = computed<readonly CollectionColumn<AccountMappingItem>[]>(() => {
    const ad = this.copy().accountDetermination;
    return [
      {
        key: 'purpose',
        header: ad.fieldPurpose,
        sortField: 'purpose',
        value: (r) => this.purposeLabel(r.purposeCode),
      },
      {
        key: 'book',
        header: ad.filterBook,
        sortField: 'book',
        value: (r) => this.bookLabel(r.bookId),
      },
      {
        key: 'account',
        header: ad.fieldAccount,
        sortField: 'account',
        value: (r) => this.accountLabel(r.accountId),
      },
      {
        key: 'source',
        header: ad.fieldSource,
        value: () => ad.companyDefault,
      },
      {
        key: 'effectiveRange',
        header: ad.fieldEffectiveRange,
        sortField: 'effectiveRange',
        value: (r) => this.effectiveRangeLabel(r.effectiveFrom, r.effectiveTo),
      },
    ];
  });

  readonly profileColumns = computed<readonly CollectionColumn<PostingProfileItem>[]>(() => {
    const ad = this.copy().accountDetermination;
    return [
      { key: 'code', header: ad.fieldCode, sortField: 'code', value: (r) => r.code },
      {
        key: 'name',
        header: this.locale.translate(this.isArabic() ? 'general.nameAr' : 'general.nameEn'),
        sortField: 'name',
        value: (r) => (this.isArabic() ? r.nameAr : r.nameEn),
      },
      {
        key: 'purpose',
        header: ad.fieldPurpose,
        sortField: 'purpose',
        value: (r) => this.purposeLabel(r.purposeCode),
      },
      {
        key: 'account',
        header: ad.fieldAccount,
        sortField: 'account',
        value: (r) => this.accountLabel(r.accountId),
      },
      {
        key: 'priority',
        header: ad.fieldPriority,
        sortField: 'priority',
        value: (r) => String(r.priority),
      },
      {
        key: 'version',
        header: ad.fieldVersion,
        sortField: 'version',
        value: (r) => `v${r.version}`,
      },
      {
        key: 'effectiveRange',
        header: ad.fieldEffectiveRange,
        sortField: 'effectiveRange',
        value: (r) => this.effectiveRangeLabel(r.effectiveFrom, r.effectiveTo),
      },
    ];
  });

  readonly mappingId = (row: AccountMappingItem) => String(row.id);
  readonly mappingLabel = (row: AccountMappingItem) => row.purposeCode;
  readonly profileId = (row: PostingProfileItem) => String(row.id);
  readonly profileLabel = (row: PostingProfileItem) => row.code;

  readonly mappingActions = (): readonly GridRowAction[] => {
    const list: GridRowAction[] = [
      { id: 'view', label: this.locale.translate('actions.view'), icon: 'view' },
    ];
    if (this.canEditMappings()) {
      list.push({ id: 'edit', label: this.locale.translate('actions.edit'), icon: 'edit' });
    }
    return list;
  };

  readonly profileActions = (): readonly GridRowAction[] => {
    const list: GridRowAction[] = [
      { id: 'view', label: this.locale.translate('actions.view'), icon: 'view' },
    ];
    if (this.canEditProfiles()) {
      list.push({ id: 'edit', label: this.locale.translate('actions.edit'), icon: 'edit' });
    }
    return list;
  };

  readonly hasActiveMappingFilters = computed(
    () =>
      this.mappingSearch().trim().length > 0 ||
      this.mappingBookFilter() !== 'all' ||
      this.mappingPurposeFilter() !== 'all',
  );

  readonly hasActiveProfileFilters = computed(
    () =>
      this.profileSearch().trim().length > 0 ||
      this.profileBookFilter() !== 'all' ||
      this.profilePurposeFilter() !== 'all',
  );

  readonly previewInitialBookId = computed(() => {
    const primary = this.books().find((b) => b.isPrimary && !b.isDeleted) ?? this.books()[0];
    return primary?.id ?? null;
  });

  readonly previewInitialPurpose = computed(() => {
    if (this.activeTab() === 'mappings' && this.mappingPurposeFilter() !== 'all') {
      return this.mappingPurposeFilter();
    }
    if (this.activeTab() === 'profiles' && this.profilePurposeFilter() !== 'all') {
      return this.profilePurposeFilter();
    }
    return 'CASH';
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.lifetime.abort());
    void Promise.all([this.locale.loadNamespace('core'), this.locale.loadNamespace('accounting')]);
    if (this.canAccess()) {
      void this.loadAll();
    }
  }

  bookLabel(bookId: number): string {
    const book = this.books().find((b) => b.id === bookId);
    return book ? bookDisplayLabel(book, this.isArabic()) : `#${bookId}`;
  }

  accountLabel(accountId: number): string {
    const account = this.accounts().find((a) => a.id === accountId);
    return account ? accountDisplayLabel(account, this.isArabic()) : `#${accountId}`;
  }

  purposeLabel(code: string): string {
    return purposeDisplayLabel(code, this.copy());
  }

  effectiveRangeLabel(from: string, to: string | null): string {
    return `${from} — ${to ?? this.copy().accountDetermination.openEnded}`;
  }

  chooseTab(tab: string): void {
    if (tab === 'mappings' || tab === 'profiles') {
      this.selectedTab.set(tab);
    }
  }

  changeMappingSearch(change: CollectionSearchChange): void {
    if ('value' in change) this.mappingSearch.set(change.value);
  }

  changeProfileSearch(change: CollectionSearchChange): void {
    if ('value' in change) this.profileSearch.set(change.value);
  }

  resetMappingFilters(): void {
    this.mappingSearch.set('');
    this.mappingBookFilter.set('all');
    this.mappingPurposeFilter.set('all');
  }

  resetProfileFilters(): void {
    this.profileSearch.set('');
    this.profileBookFilter.set('all');
    this.profilePurposeFilter.set('all');
  }

  toggleCurrentToolbar(): void {
    if (this.activeTab() === 'profiles') {
      this.profileToolbar.update((open) => !open);
    } else {
      this.mappingToolbar.update((open) => !open);
    }
  }

  openAddForActiveTab(): void {
    if (this.activeTab() === 'profiles') {
      this.selectedProfile.set(null);
      this.profileError.set('');
      this.profileEditorMode.set('add');
    } else {
      this.selectedMapping.set(null);
      this.mappingError.set('');
      this.mappingEditorMode.set('add');
    }
  }

  actMapping(row: AccountMappingItem, action: string): void {
    if (action !== 'view' && action !== 'edit') return;
    this.selectedMapping.set(row);
    this.mappingError.set('');
    this.mappingEditorMode.set(action);
  }

  actProfile(row: PostingProfileItem, action: string): void {
    if (action !== 'view' && action !== 'edit') return;
    this.selectedProfile.set(row);
    this.profileError.set('');
    this.profileEditorMode.set(action);
  }

  closeMappingEditor(): void {
    this.mappingEditorMode.set(null);
    this.selectedMapping.set(null);
    this.mappingError.set('');
  }

  closeProfileEditor(): void {
    this.profileEditorMode.set(null);
    this.selectedProfile.set(null);
    this.profileError.set('');
  }

  openPreview(): void {
    this.previewResult.set(null);
    this.previewError.set('');
    this.previewOpen.set(true);
  }

  closePreview(): void {
    this.previewOpen.set(false);
    this.previewError.set('');
  }

  async loadAll(): Promise<void> {
    if (!this.canAccess()) return;
    this.loading.set(true);
    this.loadError.set('');
    try {
      const [booksRes, accountsRes, mappingsRes, profilesRes] = await Promise.all([
        firstValueFrom(this.service.books()).catch((err: unknown) => {
          if (failureStatus(err) === 403) return [] as readonly BookItem[];
          throw err;
        }),
        firstValueFrom(this.service.accountLookup()).catch((err: unknown) => {
          if (failureStatus(err) === 403) return [] as readonly AccountLookup[];
          throw err;
        }),
        this.canViewMappings()
          ? firstValueFrom(this.service.accountMappings())
          : Promise.resolve([] as readonly AccountMappingItem[]),
        this.canViewProfiles()
          ? firstValueFrom(this.service.postingProfiles())
          : Promise.resolve([] as readonly PostingProfileItem[]),
      ]);
      this.books.set(booksRes);
      this.accounts.set(accountsRes);
      this.mappings.set(mappingsRes);
      this.profiles.set(profilesRes);
    } catch (err) {
      this.loadError.set(
        extractErrorMessage(
          err,
          this.copy().accountDetermination.loadFailed,
          this.copy().accountDetermination,
        ),
      );
    } finally {
      this.loading.set(false);
    }
  }

  async saveMapping(body: AccountMappingMutation): Promise<void> {
    const mode = this.mappingEditorMode();
    const current = this.selectedMapping();
    const ad = this.copy().accountDetermination;
    this.pending.set(true);
    this.mappingError.set('');
    try {
      if (mode === 'edit' && current) {
        await firstValueFrom(
          this.service.updateAccountMapping(current.id, {
            ...body,
            rowVersion: body.rowVersion ?? current.rowVersion,
          }),
        );
        this.notices.success(ad.mappingUpdated);
      } else {
        await firstValueFrom(this.service.createAccountMapping(body));
        this.notices.success(ad.mappingCreated);
      }
      this.closeMappingEditor();
      await this.loadAll();
    } catch (err) {
      if (failureStatus(err) === 409) {
        this.notices.failure(ad.conflictReloaded);
        this.closeMappingEditor();
        await this.loadAll();
      } else {
        this.mappingError.set(extractErrorMessage(err, ad.mappingSaveFailed, ad));
      }
    } finally {
      this.pending.set(false);
    }
  }

  async saveProfile(body: PostingProfileMutation): Promise<void> {
    const mode = this.profileEditorMode();
    const current = this.selectedProfile();
    const ad = this.copy().accountDetermination;
    this.pending.set(true);
    this.profileError.set('');
    try {
      if (mode === 'edit' && current) {
        await firstValueFrom(
          this.service.updatePostingProfile(current.id, {
            ...body,
            rowVersion: body.rowVersion ?? current.rowVersion,
          }),
        );
        this.notices.success(ad.profileUpdated);
      } else {
        await firstValueFrom(this.service.createPostingProfile(body));
        this.notices.success(ad.profileCreated);
      }
      this.closeProfileEditor();
      await this.loadAll();
    } catch (err) {
      if (failureStatus(err) === 409) {
        this.notices.failure(ad.conflictReloaded);
        this.closeProfileEditor();
        await this.loadAll();
      } else {
        this.profileError.set(extractErrorMessage(err, ad.profileSaveFailed, ad));
      }
    } finally {
      this.pending.set(false);
    }
  }

  async runPreview(request: ResolveAccountPreviewRequest): Promise<void> {
    this.previewPending.set(true);
    this.previewError.set('');
    try {
      const result = await firstValueFrom(this.service.resolveAccountPreview(request));
      this.previewResult.set(result);
    } catch (err) {
      this.previewResult.set(null);
      this.previewError.set(
        extractErrorMessage(
          err,
          this.copy().accountDetermination.previewFailed,
          this.copy().accountDetermination,
        ),
      );
    } finally {
      this.previewPending.set(false);
    }
  }

  back(): void {
    void this.router.navigateByUrl('/finance/ledger-setup');
  }
}

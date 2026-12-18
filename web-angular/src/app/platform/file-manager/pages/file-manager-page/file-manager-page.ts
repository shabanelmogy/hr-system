import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { LocalizationRuntime, UiTextPipe } from '../../../localization/public-api';
import {
  ActionButton,
  CardList,
  CollectionCardFooter,
  CollectionCardTemplate,
  ConfirmationDialog,
  createLocalCollection,
  DialogPanel,
  FeedbackState,
  FileField,
  MyDataGrid,
  OptionSelect,
  PageHeader,
  PdfViewer,
  RowActions,
  ScrollViewport,
  type CollectionColumn,
  type CollectionSearchChange,
  type CollectionSource,
  type GridRowAction,
  type PageViewOption,
} from '../../../../shared/ui/public-api';
import { FileWorkspace } from '../../state/file-workspace';
import {
  acceptedFiles,
  fileGroup,
  fileGroups,
  maxFiles,
  type StoredFile,
} from '../../types/stored-file';

@Component({
  selector: 'erp-file-manager-page',
  providers: [FileWorkspace],
  imports: [
    ActionButton,
    CardList,
    CollectionCardFooter,
    CollectionCardTemplate,
    ConfirmationDialog,
    DialogPanel,
    FeedbackState,
    FileField,
    MyDataGrid,
    OptionSelect,
    PageHeader,
    PdfViewer,
    RowActions,
    ScrollViewport,
    UiTextPipe,
  ],
  templateUrl: './file-manager-page.html',
  styleUrl: './file-manager-page.scss',
})
export class FileManagerPage {
  readonly state = inject(FileWorkspace);
  private readonly locale = inject(LocalizationRuntime);
  readonly view = signal('grid');
  readonly filters = signal(false);
  readonly term = linkedSignal(() => {
    this.state.actor();
    return '';
  });
  readonly group = linkedSignal(() => {
    this.state.actor();
    return '';
  });
  readonly accepted = acceptedFiles;
  readonly maxFiles = maxFiles;
  readonly key = (row: StoredFile) => row.id;
  readonly label = (row: StoredFile) => row.fileName;
  readonly groups = computed(() => [
    { value: '', label: this.locale.translate('common.all') },
    ...fileGroups
      .filter((group) => this.state.rows().some((row) => fileGroup(row.fileExtension) === group))
      .map((group) => ({ value: group, label: this.text('group.' + group) })),
  ]);
  private readonly filtered = computed(() => {
    const term = this.term().trim().toLocaleLowerCase();
    return this.state
      .rows()
      .filter(
        (row) =>
          row.fileName.toLocaleLowerCase().includes(term) &&
          (this.view() !== 'groups' ||
            !this.group() ||
            fileGroup(row.fileExtension) === this.group()),
      );
  });
  readonly collection = createLocalCollection({
    rows: this.filtered,
    scopeKey: () =>
      JSON.stringify(['files', this.state.actor()?.tenantId, this.state.actor()?.companyId]),
    pageSizes: [5, 10, 25, 50],
    sortValues: {
      name: (row) => row.fileName,
      extension: (row) => row.fileExtension,
      date: (row) => row.createdOn,
    },
  });
  readonly source = computed<CollectionSource<StoredFile>>(() => {
    const collection = this.collection.source();
    const state = this.state.read.state();
    return state.kind === 'ready' ? collection : { query: collection.query, kind: state.kind };
  });
  readonly views = computed<readonly PageViewOption[]>(() => [
    { id: 'grid', label: this.text('gridView'), icon: 'grid' },
    { id: 'groups', label: this.text('groupView'), icon: 'cards' },
  ]);
  readonly columns = computed<readonly CollectionColumn<StoredFile>[]>(() => [
    {
      key: 'name',
      header: this.text('fileName'),
      value: this.label,
      sortField: 'name',
      minWidth: 180,
      flex: 1,
    },
    {
      key: 'extension',
      header: this.text('extension'),
      value: (row) => row.fileExtension,
      sortField: 'extension',
      width: 110,
    },
    {
      key: 'type',
      header: this.text('contentType'),
      value: (row) => row.contentType,
      minWidth: 160,
    },
    {
      key: 'date',
      header: this.locale.translate('general.createdOn'),
      value: (row) => this.date(row),
      sortField: 'date',
      minWidth: 150,
    },
  ]);
  readonly actions = (): readonly GridRowAction[] => [
    { id: 'view', icon: 'view', label: this.text('view') },
    { id: 'download', icon: 'download', label: this.text('download') },
    ...(this.state.writable()
      ? [{ id: 'delete', icon: 'archive', tone: 'danger', label: this.text('delete') } as const]
      : []),
  ];
  readonly uploadMessage = computed(() => {
    switch (this.state.uploadError()) {
      case 'size':
        return this.text('maxFileSize', { size: 50 });
      case 'type':
        return this.locale.translate('media.unsupportedExtension', 'platform-files');
      case 'name':
        return this.text('invalidFileName');
      case 'limit':
        return this.text('tooManyFiles', { count: maxFiles });
      case 'required':
        return this.text('fileRequired');
      case 'uncertain':
        return this.locale.translate('imports.submissionUncertain');
      case 'failed':
        return this.text('uploadFailed');
      default:
        return '';
    }
  });

  constructor() {
    void this.locale.loadNamespace('platform-files');
  }

  choose(view: string): void {
    if (view === 'grid' || view === 'groups') this.view.set(view);
  }

  toggleFilters(): void {
    this.filters.update((visible) => !visible);
  }

  queueFile(file: File | null, picker: FileField): void {
    if (!file) return;
    this.state.add(file);
    picker.clear();
  }

  search(change: CollectionSearchChange): void {
    if ('value' in change) this.term.set(change.value);
  }

  act(row: StoredFile, action: string): void {
    if (action === 'download') void this.state.download(row);
    if (action === 'view') void this.state.openPreview(row);
    if (action === 'delete') this.state.requestDelete(row);
  }

  date(row: StoredFile): string {
    const date = new Date(row.createdOn);
    return Number.isNaN(date.valueOf())
      ? ''
      : new Intl.DateTimeFormat(this.locale.language()).format(date);
  }

  text(key: string, params: Record<string, string | number> = {}): string {
    return this.locale.translate('files.' + key, 'platform-files', params);
  }
}

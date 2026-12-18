import {
  computed,
  DestroyRef,
  effect,
  inject,
  Injectable,
  linkedSignal,
  signal,
} from '@angular/core';
import { toObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, firstValueFrom, takeUntil } from 'rxjs';
import {
  CommandFailure,
  createScopedRead,
  downloadBlob,
  type PdfDocument,
  UnsavedChanges,
  validatePdfDocument,
} from '../../../shared/data/public-api';
import { AuthSession } from '../../auth/session.public-api';
import { fileManagerAllowed } from '../policy.public-api';
import { FileManagerService } from '../services/file-manager-service';
import { fileUploadError, maxFiles, type StoredFile } from '../types/stored-file';

type Preview =
  | { kind: 'pdf'; document: PdfDocument }
  | { kind: 'text'; text: string }
  | { kind: 'image' | 'audio' | 'video'; url: string }
  | { kind: 'unavailable' };
const empty: readonly StoredFile[] = [];
const images = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/bmp', 'image/webp']);
const audio = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'application/ogg',
]);
const video = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-msvideo',
  'video/avi',
]);

@Injectable()
export class FileWorkspace {
  readonly actor = inject(AuthSession).readIdentity;
  private readonly service = inject(FileManagerService);
  private readonly drafts = inject(UnsavedChanges);
  private readonly destroy = inject(DestroyRef);
  private readonly actorChanges = toObservable(this.actor);
  readonly read = createScopedRead(this.actor, fileManagerAllowed, () => this.service.list());
  readonly rows = computed(() => {
    const state = this.read.state();
    return state.kind === 'ready' ? state.data : empty;
  });
  readonly writable = computed(
    () => fileManagerAllowed(this.actor()) && !this.actor()?.tenantReadOnly,
  );
  readonly uploadOpen = linkedSignal(() => {
    this.actor();
    return false;
  });
  readonly queue = linkedSignal<readonly File[]>(() => {
    this.actor();
    return [];
  });
  readonly deleteTarget = linkedSignal<StoredFile | null>(() => {
    this.actor();
    return null;
  });
  readonly previewTarget = linkedSignal<StoredFile | null>(() => {
    this.actor();
    return null;
  });
  readonly preview = linkedSignal<Preview | null>(() => {
    this.previewTarget();
    return null;
  });
  readonly previewLoading = signal(false);
  readonly pending = signal(false);
  readonly uploadUncertain = linkedSignal(() => {
    this.actor();
    return false;
  });
  readonly deleteUncertain = linkedSignal(() => {
    this.actor();
    return false;
  });
  readonly uploadError = signal('');
  readonly deleteError = signal(false);
  readonly downloadError = signal(false);
  private readonly objectUrl = signal('');
  private readonly revision = signal(0);

  constructor() {
    effect((cleanup) => {
      const url = this.objectUrl();
      if (url) cleanup(() => URL.revokeObjectURL(url));
    });
    const unregister = this.drafts.register({
      read: () => ({
        identity: 'file-upload',
        revision: this.revision(),
        active: this.uploadOpen() || this.pending(),
        unsaved: this.queue().length > 0,
        pending: this.pending(),
      }),
      invalidate: () => this.resetUpload(),
    });
    this.actorChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.objectUrl.set('');
      this.uploadError.set('');
      this.deleteError.set(false);
      this.downloadError.set(false);
      this.previewLoading.set(false);
    });
    inject(DestroyRef).onDestroy(unregister);
  }

  add(file: File): void {
    if (!this.writable() || !this.uploadOpen() || this.pending() || this.uploadUncertain()) return;
    const error = fileUploadError(file);
    if (error || this.queue().length >= maxFiles) {
      this.uploadError.set(error ?? 'limit');
      return;
    }
    this.uploadError.set('');
    if (
      this.queue().some(
        (value) =>
          value.name === file.name &&
          value.size === file.size &&
          value.lastModified === file.lastModified,
      )
    )
      return;
    this.revision.update((revision) => revision + 1);
    this.queue.update((queue) => [...queue, file]);
  }

  remove(file: File): void {
    if (this.pending() || this.uploadUncertain()) return;
    this.revision.update((revision) => revision + 1);
    this.queue.update((queue) => queue.filter((item) => item !== file));
  }

  async closeUpload(): Promise<void> {
    const stamp = this.drafts.stamp();
    if ((await this.drafts.request('file-upload:close')) && this.drafts.matches(stamp))
      this.resetUpload();
  }

  private resetUpload(): void {
    this.revision.update((revision) => revision + 1);
    this.queue.set([]);
    this.uploadOpen.set(false);
    this.uploadError.set('');
    this.uploadUncertain.set(false);
  }

  async upload(): Promise<void> {
    const actor = this.actor();
    if (
      !actor ||
      !this.writable() ||
      !this.uploadOpen() ||
      this.pending() ||
      this.uploadUncertain()
    )
      return;
    const files = this.queue();
    if (!files.length) {
      this.uploadError.set('required');
      return;
    }
    this.pending.set(true);
    this.uploadError.set('');
    try {
      await firstValueFrom(
        this.service
          .upload(files)
          .pipe(
            takeUntil(this.actorChanges.pipe(filter((next) => next !== actor))),
            takeUntilDestroyed(this.destroy),
          ),
      );
      if (this.actor() !== actor) return;
      this.resetUpload();
      this.read.refreshInBackground();
    } catch (error: unknown) {
      if (this.actor() !== actor) return;
      const uncertain = !(error instanceof CommandFailure) || error.outcome === 'uncertain';
      this.uploadUncertain.set(uncertain);
      this.uploadError.set(uncertain ? 'uncertain' : 'failed');
      if (uncertain) this.read.refreshInBackground();
    } finally {
      this.pending.set(false);
    }
  }

  requestDelete(row: StoredFile): void {
    if (!this.writable() || this.pending() || !this.rows().includes(row)) return;
    this.deleteError.set(false);
    this.deleteUncertain.set(false);
    this.deleteTarget.set(row);
  }

  async delete(): Promise<void> {
    const actor = this.actor();
    const target = this.deleteTarget();
    if (!actor || !target || !this.writable() || this.pending() || this.deleteUncertain()) return;
    if (
      !this.rows().some(
        ({ id, storedFileName }) => id === target.id && storedFileName === target.storedFileName,
      )
    )
      return;
    this.pending.set(true);
    this.deleteError.set(false);
    try {
      await firstValueFrom(
        this.service
          .delete(target)
          .pipe(
            takeUntil(this.actorChanges.pipe(filter((next) => next !== actor))),
            takeUntilDestroyed(this.destroy),
          ),
      );
      if (this.actor() !== actor) return;
      this.deleteTarget.set(null);
      this.read.refreshInBackground();
    } catch (error: unknown) {
      if (this.actor() !== actor) return;
      const uncertain = !(error instanceof CommandFailure) || error.outcome === 'uncertain';
      this.deleteError.set(true);
      this.deleteUncertain.set(uncertain);
      if (uncertain) this.read.refreshInBackground();
    } finally {
      this.pending.set(false);
    }
  }

  async download(row: StoredFile): Promise<void> {
    const actor = this.actor();
    if (!actor || !fileManagerAllowed(actor) || !this.rows().some(({ id }) => id === row.id))
      return;
    this.downloadError.set(false);
    try {
      const file = await firstValueFrom(
        this.service
          .download(row)
          .pipe(
            takeUntil(this.actorChanges.pipe(filter((next) => next !== actor))),
            takeUntilDestroyed(this.destroy),
          ),
      );
      if (!this.destroy.destroyed && this.actor() === actor) downloadBlob(file, row.fileName);
    } catch {
      if (this.actor() === actor) this.downloadError.set(true);
    }
  }

  async openPreview(row: StoredFile): Promise<void> {
    const actor = this.actor();
    if (!actor || !fileManagerAllowed(actor) || !this.rows().includes(row)) return;
    this.previewTarget.set(row);
    this.objectUrl.set('');
    this.preview.set(null);
    this.previewLoading.set(true);
    const current = () =>
      !this.destroy.destroyed && this.actor() === actor && this.previewTarget() === row;
    try {
      const blob = await firstValueFrom(
        this.service
          .preview(row)
          .pipe(
            takeUntil(this.actorChanges.pipe(filter((next) => next !== actor))),
            takeUntilDestroyed(this.destroy),
          ),
      );
      if (!current()) return;
      const type = blob.type.split(';')[0]?.toLowerCase() ?? '';
      if (type === 'application/pdf') {
        const document = await validatePdfDocument(blob);
        if (current()) this.preview.set({ kind: 'pdf', document });
      } else if ((type === 'text/plain' || type === 'text/csv') && blob.size <= 2 * 1024 * 1024) {
        const text = await blob.text();
        if (current()) this.preview.set({ kind: 'text', text });
      } else {
        const kind = images.has(type)
          ? 'image'
          : audio.has(type)
            ? 'audio'
            : video.has(type)
              ? 'video'
              : null;
        if (kind) {
          const url = URL.createObjectURL(blob);
          this.objectUrl.set(url);
          this.preview.set({ kind, url });
        } else {
          this.preview.set({ kind: 'unavailable' });
        }
      }
    } catch {
      if (current()) this.preview.set({ kind: 'unavailable' });
    } finally {
      if (current()) this.previewLoading.set(false);
    }
  }

  closePreview(): void {
    this.previewTarget.set(null);
    this.previewLoading.set(false);
    this.objectUrl.set('');
  }
}

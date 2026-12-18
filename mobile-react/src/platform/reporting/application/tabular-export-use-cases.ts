import {
  collectExportCursor,
  collectExportPages,
  projectTabularRows,
  type TabularColumn,
  type TabularCulture,
  type TabularCursorPage,
  type TabularFormat,
  type TabularPage,
} from '../domain/models/tabular-export';
import type { TabularExportRepository } from '../domain/repositories/tabular-export-repository';

export interface CollectionExportRequest<T> {
  readonly format: TabularFormat;
  readonly fileName: string;
  readonly culture: TabularCulture;
  readonly columns: readonly TabularColumn<T>[];
  readonly isCurrent: () => boolean;
  /** Server-paged screens read every page of the current criteria. */
  readonly readPage?: (page: number) => Promise<TabularPage<T>>;
  readonly rowId?: (row: T) => string | number;
  /** Cursor-paged screens (audit trail) follow every next cursor. */
  readonly readCursor?: (cursor: string | null) => Promise<TabularCursorPage<T>>;
  /** Screens that already hold the complete filtered list export it directly. */
  readonly rows?: readonly T[];
}

export function createTabularExportUseCases(repository: TabularExportRepository) {
  return {
    async exportCollection<T>(request: CollectionExportRequest<T>): Promise<void> {
      const rows = request.readPage && request.rowId
        ? await collectExportPages({ read: request.readPage, rowId: request.rowId, isCurrent: request.isCurrent })
        : request.readCursor && request.rowId
          ? await collectExportCursor({ read: request.readCursor, rowId: request.rowId, isCurrent: request.isCurrent })
          : request.rows ?? [];
      const records = projectTabularRows(request.columns, rows);
      await repository.writeGlobal({ rows: records, format: request.format, fileName: request.fileName, culture: request.culture });
    },
  };
}

export type TabularExportUseCases = ReturnType<typeof createTabularExportUseCases>;

/** Framework-neutral all-filtered export rules shared with the web client. */
export type TabularFormat = 'xlsx' | 'csv';
export type TabularCulture = 'en' | 'ar';
export type TabularScalar = string | number | boolean | null;
export type TabularRecord = Readonly<Record<string, TabularScalar>>;

export interface TabularColumn<T> {
  readonly key: string;
  readonly header: string;
  readonly value: (row: T) => TabularScalar | undefined;
}

export interface TabularPage<T> {
  readonly rows: readonly T[];
  readonly total: number;
}

export interface TabularCursorPage<T> {
  readonly rows: readonly T[];
  readonly nextCursor: string | null;
}

export interface TabularFileRequest {
  readonly rows: readonly TabularRecord[];
  readonly format: TabularFormat;
  readonly fileName: string;
  readonly culture: TabularCulture;
}

export type TabularExportFailure = 'limit' | 'changed' | 'invalid' | 'empty';

export class TabularExportError extends Error {
  constructor(readonly reason: TabularExportFailure) {
    super('Tabular export ' + reason);
    this.name = 'TabularExportError';
  }
}

export const tabularExportLimits = Object.freeze({
  rows: 100000,
  columns: 200,
  cells: 2000000,
  bytes: 8 * 1024 * 1024,
});

const fileNamePattern = /^[\p{Letter}\p{Number} _-]{1,90}$/u;

export function isValidTabularRequest(request: Omit<TabularFileRequest, 'rows'>): boolean {
  return (request.format === 'xlsx' || request.format === 'csv')
    && (request.culture === 'en' || request.culture === 'ar')
    && fileNamePattern.test(request.fileName);
}

function utf8Length(value: string): number {
  let bytes = 0;
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

function validScalar(value: unknown): value is TabularScalar {
  return value === null
    || typeof value === 'boolean'
    || (typeof value === 'number' && Number.isFinite(value))
    || (typeof value === 'string' && value.length <= 32767);
}

/** Projects rows to unique, translated headers; action/selection columns never export. */
export function projectTabularRows<T>(columns: readonly TabularColumn<T>[], rows: readonly T[]): readonly TabularRecord[] {
  const exported = columns.filter((column) => !['actions', 'details', 'selection'].includes(column.key) && !column.key.startsWith('__'));
  if (!rows.length) throw new TabularExportError('empty');
  if (!exported.length || exported.length > tabularExportLimits.columns || rows.length > tabularExportLimits.rows
    || rows.length * exported.length > tabularExportLimits.cells) throw new TabularExportError('limit');
  const used = new Set<string>();
  const labels = exported.map((column) => {
    const base = column.header.trim();
    if (!base || base.length > 140) throw new TabularExportError('invalid');
    let label = base;
    let suffix = 1;
    while (used.has(label.toLocaleLowerCase('en'))) label = `${base} (${++suffix})`;
    used.add(label.toLocaleLowerCase('en'));
    return label;
  });
  let bytes = 2;
  return rows.map((row) => {
    const record: Record<string, TabularScalar> = {};
    exported.forEach((column, index) => {
      const value = column.value(row) ?? null;
      if (!validScalar(value)) throw new TabularExportError('invalid');
      record[labels[index]] = value;
    });
    bytes += utf8Length(JSON.stringify(record)) + 1;
    if (bytes > tabularExportLimits.bytes) throw new TabularExportError('limit');
    return record;
  });
}

/** Reads every page of the current server criteria; a moving total or duplicate row aborts. */
export async function collectExportPages<T>(options: {
  readonly read: (page: number) => Promise<TabularPage<T>>;
  readonly rowId: (row: T) => string | number;
  readonly isCurrent: () => boolean;
  readonly maximumRows?: number;
}): Promise<readonly T[]> {
  const maximum = Math.min(options.maximumRows ?? tabularExportLimits.rows, tabularExportLimits.rows);
  const rows: T[] = [];
  const identities = new Set<string>();
  let expected: number | null = null;
  for (let page = 1; page <= maximum + 1; page++) {
    if (!options.isCurrent()) throw new TabularExportError('changed');
    const result = await options.read(page);
    if (!options.isCurrent()) throw new TabularExportError('changed');
    if (!Number.isSafeInteger(result.total) || result.total < 0) throw new TabularExportError('invalid');
    if (result.total > maximum) throw new TabularExportError('limit');
    expected ??= result.total;
    if (result.total !== expected || (!result.rows.length && rows.length < expected)) throw new TabularExportError('changed');
    for (const row of result.rows) {
      const identity = String(options.rowId(row));
      if (identities.has(identity)) throw new TabularExportError('changed');
      identities.add(identity);
      rows.push(row);
    }
    if (rows.length > expected) throw new TabularExportError('changed');
    if (rows.length === expected) return rows;
  }
  throw new TabularExportError('limit');
}

/** Reads every cursor page of the current criteria; a repeated cursor or row aborts. */
export async function collectExportCursor<T>(options: {
  readonly read: (cursor: string | null) => Promise<TabularCursorPage<T>>;
  readonly rowId: (row: T) => string | number;
  readonly isCurrent: () => boolean;
}): Promise<readonly T[]> {
  const rows: T[] = [];
  const identities = new Set<string>();
  const cursors = new Set<string>();
  let cursor: string | null = null;
  for (let page = 0; page <= tabularExportLimits.rows; page++) {
    if (!options.isCurrent()) throw new TabularExportError('changed');
    const result: TabularCursorPage<T> = await options.read(cursor);
    if (!options.isCurrent()) throw new TabularExportError('changed');
    for (const row of result.rows) {
      const identity = String(options.rowId(row));
      if (identities.has(identity)) throw new TabularExportError('changed');
      identities.add(identity);
      rows.push(row);
      if (rows.length > tabularExportLimits.rows) throw new TabularExportError('limit');
    }
    if (result.nextCursor === null) return rows;
    if (!result.nextCursor || cursors.has(result.nextCursor)) throw new TabularExportError('changed');
    cursors.add(result.nextCursor);
    cursor = result.nextCursor;
  }
  throw new TabularExportError('limit');
}

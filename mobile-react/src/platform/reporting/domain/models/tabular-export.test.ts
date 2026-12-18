import {
  collectExportCursor,
  collectExportPages,
  projectTabularRows,
  TabularExportError,
  type TabularColumn,
} from './tabular-export';

interface Row { id: number; name: string; count: number }
const columns: TabularColumn<Row>[] = [
  { key: 'name', header: 'Name', value: (row) => row.name },
  { key: 'count', header: 'Name', value: (row) => row.count },
  { key: 'actions', header: 'Actions', value: () => 'x' },
];
const rows = (from: number, to: number): Row[] =>
  Array.from({ length: to - from + 1 }, (_, index) => ({ id: from + index, name: `Row ${from + index}`, count: index }));

describe('all-filtered tabular export rules', () => {
  it('projects translated unique headers and never exports action columns', () => {
    expect(projectTabularRows(columns, rows(1, 2))).toEqual([
      { Name: 'Row 1', 'Name (2)': 0 },
      { Name: 'Row 2', 'Name (2)': 1 },
    ]);
  });
  it('reports an empty or invalid projection with a typed reason', () => {
    expect(() => projectTabularRows(columns, [])).toThrow(new TabularExportError('empty'));
    expect(() => projectTabularRows([{ key: 'n', header: 'N', value: () => Number.NaN }], rows(1, 1))).toThrow(new TabularExportError('invalid'));
  });
  it('reads every page of the frozen total and stops when complete', async () => {
    const read = jest.fn(async (page: number) => ({ rows: page === 1 ? rows(1, 2) : rows(3, 3), total: 3 }));
    await expect(collectExportPages({ read, rowId: (row) => row.id, isCurrent: () => true })).resolves.toHaveLength(3);
    expect(read).toHaveBeenCalledTimes(2);
  });
  it('aborts when the total moves, a row repeats, or the criteria change', async () => {
    let total = 3;
    await expect(collectExportPages({ read: async () => ({ rows: rows(1, 2), total: total++ }), rowId: (row) => row.id, isCurrent: () => true }))
      .rejects.toEqual(new TabularExportError('changed'));
    await expect(collectExportPages({ read: async () => ({ rows: rows(1, 2), total: 4 }), rowId: (row) => row.id, isCurrent: () => true }))
      .rejects.toEqual(new TabularExportError('changed'));
    await expect(collectExportPages({ read: async () => ({ rows: rows(1, 2), total: 2 }), rowId: (row) => row.id, isCurrent: () => false }))
      .rejects.toEqual(new TabularExportError('changed'));
  });
  it('follows cursors to the end and rejects a repeated cursor', async () => {
    const pages: Record<string, { rows: Row[]; nextCursor: string | null }> = {
      start: { rows: rows(1, 2), nextCursor: 'b' },
      b: { rows: rows(3, 3), nextCursor: null },
    };
    await expect(collectExportCursor({ read: async (cursor) => pages[cursor ?? 'start'], rowId: (row) => row.id, isCurrent: () => true }))
      .resolves.toHaveLength(3);
    await expect(collectExportCursor({ read: async (cursor) => ({ rows: rows(cursor ? 3 : 1, cursor ? 3 : 2), nextCursor: 'same' }), rowId: (row) => row.id, isCurrent: () => true }))
      .rejects.toEqual(new TabularExportError('changed'));
  });
});

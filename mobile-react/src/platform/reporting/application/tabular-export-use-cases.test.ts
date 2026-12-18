import { createTabularExportUseCases } from './tabular-export-use-cases';

const columns = [{ key: 'name', header: 'Name', value: (row: { id: number; name: string }) => row.name }];

describe('collection export use cases', () => {
  const repository = { writeGlobal: jest.fn().mockResolvedValue(undefined) };
  const cases = createTabularExportUseCases(repository);
  beforeEach(() => jest.clearAllMocks());

  it('collects every server page before writing one projected file', async () => {
    const readPage = jest.fn(async (page: number) => ({ rows: [{ id: page, name: `Row ${page}` }], total: 2 }));
    await cases.exportCollection({ format: 'xlsx', fileName: 'countries', culture: 'en', columns, readPage, rowId: (row) => row.id, isCurrent: () => true });
    expect(readPage).toHaveBeenCalledTimes(2);
    expect(repository.writeGlobal).toHaveBeenCalledWith({ rows: [{ Name: 'Row 1' }, { Name: 'Row 2' }], format: 'xlsx', fileName: 'countries', culture: 'en' });
  });
  it('follows cursors and exports already-filtered local rows', async () => {
    const readCursor = jest.fn(async (cursor: string | null) => ({ rows: [{ id: cursor ? 2 : 1, name: cursor ? 'B' : 'A' }], nextCursor: cursor ? null : 'next' }));
    await cases.exportCollection({ format: 'csv', fileName: 'audit-trail', culture: 'ar', columns, readCursor, rowId: (row) => row.id, isCurrent: () => true });
    expect(repository.writeGlobal).toHaveBeenLastCalledWith(expect.objectContaining({ rows: [{ Name: 'A' }, { Name: 'B' }], format: 'csv', culture: 'ar' }));
    await cases.exportCollection({ format: 'csv', fileName: 'tenants', culture: 'en', columns, rows: [{ id: 9, name: 'Local' }], isCurrent: () => true });
    expect(repository.writeGlobal).toHaveBeenLastCalledWith(expect.objectContaining({ rows: [{ Name: 'Local' }], fileName: 'tenants' }));
  });
  it('writes nothing for an empty result', async () => {
    await expect(cases.exportCollection({ format: 'xlsx', fileName: 'tenants', culture: 'en', columns, rows: [], isCurrent: () => true })).rejects.toThrow('Tabular export empty');
    expect(repository.writeGlobal).not.toHaveBeenCalled();
  });
});

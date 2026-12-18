import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { axiosClient } from '@/src/core/api';
import { createSensitiveCacheFile } from '@/src/core/storage/sensitive-file-cache';
import { tabularExportRemoteDataSource } from './tabular-export-remote-data-source';

jest.mock('@/src/core/api', () => ({ axiosClient: { post: jest.fn() } }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(), shareAsync: jest.fn() }));
jest.mock('@/src/core/storage/sensitive-file-cache', () => ({ createSensitiveCacheFile: jest.fn() }));

describe('global Super Admin tabular export', () => {
  const file = new File(Paths.cache, 'countries.xlsx');
  const rows = [{ Name: 'Egypt', States: 4 }];
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(axiosClient.post).mockResolvedValue({ data: new Uint8Array([0x50, 0x4b, 0x03, 0x04]).buffer });
    jest.mocked(Sharing.isAvailableAsync).mockResolvedValue(true);
    jest.mocked(Sharing.shareAsync).mockResolvedValue(undefined);
    jest.spyOn(file, 'write').mockImplementation(() => undefined);
    jest.spyOn(file, 'delete').mockImplementation(() => undefined);
    jest.spyOn(file, 'exists', 'get').mockReturnValue(true);
    jest.mocked(createSensitiveCacheFile).mockReturnValue(file);
  });
  it('posts the projected rows to the global Reporting endpoint and shares the XLSX file', async () => {
    await tabularExportRemoteDataSource.writeGlobal({ rows, format: 'xlsx', fileName: 'countries', culture: 'ar' });
    expect(axiosClient.post).toHaveBeenCalledWith('global-data-exports/xlsx/countries/ar', rows, { responseType: 'arraybuffer', timeout: 60000 });
    expect(createSensitiveCacheFile).toHaveBeenCalledWith('download', 'countries.xlsx');
    expect(Sharing.shareAsync).toHaveBeenCalledWith(file.uri, { mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', UTI: 'org.openxmlformats.spreadsheetml.sheet' });
    expect(file.delete).toHaveBeenCalledTimes(1);
  });
  it('shares CSV with its own type and still deletes the temporary file when sharing fails', async () => {
    jest.mocked(axiosClient.post).mockResolvedValue({ data: new TextEncoder().encode('Name\nEgypt').buffer });
    jest.mocked(Sharing.shareAsync).mockRejectedValue(new Error('unavailable'));
    await expect(tabularExportRemoteDataSource.writeGlobal({ rows, format: 'csv', fileName: 'tenant-admins', culture: 'en' })).rejects.toThrow();
    expect(createSensitiveCacheFile).toHaveBeenCalledWith('download', 'tenant-admins.csv');
    expect(file.delete).toHaveBeenCalledTimes(1);
  });
  it('rejects unsafe metadata and malformed spreadsheets before sharing', async () => {
    await expect(tabularExportRemoteDataSource.writeGlobal({ rows, format: 'xlsx', fileName: '../x', culture: 'en' })).rejects.toThrow();
    expect(axiosClient.post).not.toHaveBeenCalled();
    jest.mocked(axiosClient.post).mockResolvedValue({ data: new TextEncoder().encode('oops').buffer });
    await expect(tabularExportRemoteDataSource.writeGlobal({ rows, format: 'xlsx', fileName: 'countries', culture: 'en' })).rejects.toThrow();
    expect(Sharing.shareAsync).not.toHaveBeenCalled();
  });
});

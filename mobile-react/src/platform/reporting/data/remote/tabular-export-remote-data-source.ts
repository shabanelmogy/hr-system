import * as Sharing from 'expo-sharing';

import { axiosClient } from '@/src/core/api';
import { createSensitiveCacheFile } from '@/src/core/storage/sensitive-file-cache';

import { isValidTabularRequest, TabularExportError } from '../../domain/models/tabular-export';
import type { TabularExportRepository } from '../../domain/repositories/tabular-export-repository';
import { tabularExportEndpoints } from './tabular-export-endpoints';

const mimeTypes = {
  xlsx: { mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', UTI: 'org.openxmlformats.spreadsheetml.sheet' },
  csv: { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' },
} as const;

/** Generates the file on the Reporting API and hands it to the platform share sheet. */
export const tabularExportRemoteDataSource: TabularExportRepository = {
  async writeGlobal(request) {
    if (!isValidTabularRequest(request)) throw new TabularExportError('invalid');
    const response = await axiosClient.post<ArrayBuffer>(
      tabularExportEndpoints.global(request.format, request.fileName, request.culture),
      request.rows,
      { responseType: 'arraybuffer', timeout: 60000 },
    );
    const bytes = response.data;
    if (!(bytes instanceof ArrayBuffer) || bytes.byteLength < 4) throw new Error('Invalid export response');
    const content = new Uint8Array(bytes);
    if (request.format === 'xlsx' && (content[0] !== 0x50 || content[1] !== 0x4b)) throw new Error('Invalid XLSX response');
    if (!await Sharing.isAvailableAsync()) throw new Error('File sharing unavailable');
    const file = createSensitiveCacheFile('download', `${request.fileName}.${request.format}`);
    try {
      file.write(content);
      await Sharing.shareAsync(file.uri, mimeTypes[request.format]);
    } finally {
      if (file.exists) file.delete();
    }
  },
};

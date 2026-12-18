import type { TabularCulture, TabularFormat } from '../../domain/models/tabular-export';

export const tabularExportEndpoints = {
  global: (format: TabularFormat, fileName: string, culture: TabularCulture) =>
    `global-data-exports/${format}/${encodeURIComponent(fileName)}/${culture}`,
} as const;

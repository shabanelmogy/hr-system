import { createTabularExportUseCases } from '../application/tabular-export-use-cases';
import { tabularExportRemoteDataSource } from '../data/remote/tabular-export-remote-data-source';

export const tabularExportApi = createTabularExportUseCases(tabularExportRemoteDataSource);

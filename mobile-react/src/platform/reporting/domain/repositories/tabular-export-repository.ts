import type { TabularFileRequest } from '../models/tabular-export';

/** Writes a projected collection to a downloadable file and hands it to the user. */
export interface TabularExportRepository {
  writeGlobal(request: TabularFileRequest): Promise<void>;
}

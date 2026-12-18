import * as z from 'zod/mini';

const storedFileSchema = z.object({
  id: z.uuid(),
  fileName: z.string().check(z.minLength(1)),
  storedFileName: z.string().check(z.minLength(1)),
  contentType: z.string(),
  fileExtension: z.string(),
  createdOn: z.string(),
  isDeleted: z.boolean(),
});
export type StoredFile = z.infer<typeof storedFileSchema>;

const files = z.array(storedFileSchema);
export function parseStoredFiles(value: unknown): readonly StoredFile[] {
  const rows = files.parse(value);
  if (new Set(rows.map(({ id }) => id)).size !== rows.length)
    throw Error('Duplicate file identity');
  return rows.filter((row) => !row.isDeleted);
}

const extensions = {
  images: ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'],
  video: ['mp4', 'webm', 'mov', 'qt', 'avi'],
  audio: ['mp3', 'wav', 'ogg'],
  documents: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'csv', 'txt'],
  archives: ['zip', 'rar'],
} as const;

export const fileGroups = ['images', 'video', 'audio', 'documents', 'archives', 'other'] as const;
export type FileGroup = (typeof fileGroups)[number];
export const maxFiles = 10;
export const maxFileBytes = 50 * 1024 * 1024;
export const acceptedFiles = Object.values(extensions)
  .flat()
  .map((ext) => '.' + ext)
  .join(',');

export function fileGroup(extension: string): FileGroup {
  const key = extension.toLowerCase().replace(/^\./, '');
  return (
    fileGroups.find(
      (group) => group !== 'other' && (extensions[group] as readonly string[]).includes(key),
    ) ?? 'other'
  );
}

export function fileUploadError(file: File): 'size' | 'type' | 'name' | null {
  if (!file.size || file.size > maxFileBytes) return 'size';
  if (fileGroup(file.name.split('.').at(-1) ?? '') === 'other') return 'type';
  if (!/^[A-Za-z0-9_. -]+$/.test(file.name)) return 'name';
  return null;
}

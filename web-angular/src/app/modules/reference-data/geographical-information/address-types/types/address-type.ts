import * as z from 'zod/mini';

const id = z.int().check(z.positive());
const count = z.int().check(z.minimum(0));
const addressTypeSchema = z.object({
  id,
  nameAr: z.string(),
  nameEn: z.string(),
  isDeleted: z.boolean(),
  createdOn: z.string(),
  updatedOn: z.nullable(z.string()),
});
const listItem = z.extend(addressTypeSchema, { addressesCount: count });
const page = z.object({
  items: z.array(listItem),
  metaData: z.object({ totalCount: count, hasNext: z.boolean(), totalPages: count }),
});

export type AddressType = z.infer<typeof addressTypeSchema>;
export type AddressTypeListItem = z.infer<typeof listItem>;
export const parseAddressType = (body: unknown) => addressTypeSchema.parse(body);
export const parseAddressTypePage = (body: unknown) => page.parse(body);

export const addressTypeSortKeys = ['nameAr', 'nameEn', 'createdOn'] as const;
export const addressTypeSearchFields = ['all', 'nameAr', 'nameEn'] as const;
export const addressTypeSearchOperators = [
  'contains',
  'doesNotContain',
  'equals',
  'doesNotEqual',
  'startsWith',
  'endsWith',
] as const;
export const addressTypeStatuses = ['active', 'archived', 'all'] as const;

export type AddressTypeQuery = {
  pageNumber: number;
  pageSize: number;
  search: string;
  searchField: (typeof addressTypeSearchFields)[number];
  searchOperator: (typeof addressTypeSearchOperators)[number];
  status: (typeof addressTypeStatuses)[number];
  sortBy: (typeof addressTypeSortKeys)[number];
  sortDirection: 'asc' | 'desc';
};
export const initialAddressTypeQuery: AddressTypeQuery = {
  pageNumber: 1,
  pageSize: 10,
  search: '',
  searchField: 'all',
  searchOperator: 'contains',
  status: 'active',
  sortBy: 'createdOn',
  sortDirection: 'desc',
};

export const addressTypeFields = ['nameAr', 'nameEn'] as const;
export const emptyAddressTypeDraft = { nameAr: '', nameEn: '' };
export type AddressTypeDraft = typeof emptyAddressTypeDraft;

export function addressTypeNameError(value: string) {
  const name = value.trim();
  if (!name) return 'required';
  if (name.length < 2) return 'minLength';
  if (name.length > 100) return 'maxLength';
  if (/[\p{Cc}\p{Cf}\p{Cs}]/u.test(name)) return 'invalidText';
  return null;
}

export function addressTypePayload({ nameAr, nameEn }: AddressTypeDraft): AddressTypeDraft {
  if (addressTypeNameError(nameAr) || addressTypeNameError(nameEn))
    throw Error('Invalid address type names');
  return { nameAr: nameAr.trim(), nameEn: nameEn.trim() };
}

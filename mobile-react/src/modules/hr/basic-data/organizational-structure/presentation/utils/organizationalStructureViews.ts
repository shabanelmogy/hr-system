import type { OrganizationalResource } from '../../domain/models/organizational-structure';

export function getOrganizationalDefaultView(_resource: OrganizationalResource): 'table' | 'tree' {
  return 'table';
}

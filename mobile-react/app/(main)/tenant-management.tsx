import { ROUTES } from '@/src/core/constants/routes';
import { RouteGuard } from '@/src/platform/auth';
import { TenantAdminManagementScreen } from '@/src/platform/tenant-admins';
import { TenantManagementScreen } from '@/src/platform/tenants';

// The route composes the Tenant editor's Administrators tab; both owners stay independent.
const renderAdministrators = (tenantId: string) => <TenantAdminManagementScreen embedded tenantId={tenantId} />;

export default function TenantManagementRoute() {
  return (
    <RouteGuard path={ROUTES.tenantManagement}>
      <TenantManagementScreen renderAdministrators={renderAdministrators} />
    </RouteGuard>
  );
}

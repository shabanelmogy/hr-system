import { ROUTES } from '@/src/core/constants/routes';
import { RouteGuard } from '@/src/platform/auth';
import { BranchesScreen } from '@/src/platform/tenant-administration';

export default function AdministrationBranchesRoute() {
  return (
    <RouteGuard path={ROUTES.administration.branches}>
      <BranchesScreen />
    </RouteGuard>
  );
}

import { ROUTES } from '@/src/core/constants/routes';
import { BranchesScreen } from '@/src/modules/hr/basic-data/organizational-structure';
import { RouteGuard } from '@/src/platform/auth';

export default function AdministrationBranchesRoute() {
  return (
    <RouteGuard path={ROUTES.administration.branches}>
      <BranchesScreen />
    </RouteGuard>
  );
}

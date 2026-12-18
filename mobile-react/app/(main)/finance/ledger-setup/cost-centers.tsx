import { ROUTES } from '@/src/core/constants/routes';
import { CostCentersScreen } from '@/src/modules/accounting';
import { RouteGuard } from '@/src/platform/auth';

export default function CostCentersRoute() {
  return (
    <RouteGuard path={ROUTES.finance.ledgerSetup.costCenters}>
      <CostCentersScreen />
    </RouteGuard>
  );
}

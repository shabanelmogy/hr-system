import { Redirect } from 'expo-router';
import { asHref, ROUTES } from '@/src/core/constants/routes';

export default function LegacyCostCentersRoute() {
  return <Redirect href={asHref(ROUTES.finance.ledgerSetup.costCenters)} />;
}

import { Redirect } from 'expo-router';
import { asHref, ROUTES } from '@/src/core/constants/routes';

export default function HierarchyLevelsRoute() {
  return <Redirect href={asHref(ROUTES.finance.ledgerSetup.accounts)} />;
}

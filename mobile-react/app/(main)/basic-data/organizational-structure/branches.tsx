import { Redirect } from 'expo-router';
import { asHref, ROUTES } from '@/src/core/constants/routes';

export default function LegacyBranchesRoute() {
  return <Redirect href={asHref(ROUTES.administration.branches)} />;
}

import { ROUTES } from '@/src/core/constants/routes';
import { RouteGuard } from '@/src/platform/auth';
import { SystemLocalizationsScreen } from '@/src/platform/tenant-administration/company-localizations';

/** System UI texts is its own Administration page, as in web-angular (not a Settings tab). */
export default function SystemUiTextsRoute() {
  return <RouteGuard path={ROUTES.systemUiTexts}><SystemLocalizationsScreen /></RouteGuard>;
}

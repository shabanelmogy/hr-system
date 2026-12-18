import { BasicDataLayout } from '@/src/modules/hr/basic-data';
import { AppDrawerContent } from '@/src/shell/layouts';

export default function BasicDataRouteLayout() {
  // Basic data destinations are grouped in the main menu, so its screens keep that same menu.
  return <BasicDataLayout drawerContent={(props) => <AppDrawerContent {...props} />} />;
}

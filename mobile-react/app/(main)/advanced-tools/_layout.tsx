import { PlatformToolModuleLayout } from '@/src/platform/tools/navigation';
import { AppDrawerContent } from '@/src/shell/layouts';

export default function AdvancedToolsLayout() {
  // Every advanced tool is listed under Administration in the main menu, which stays available here.
  return <PlatformToolModuleLayout drawerContent={(props) => <AppDrawerContent {...props} />} moduleId="advancedTools" />;
}

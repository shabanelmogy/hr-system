import type { Routes } from '@angular/router';

export const moduleRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/module-workspace/module-workspace').then((m) => m.ModuleWorkspace),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./pages/module-browser/module-browser').then((m) => m.ModuleBrowser),
      },
      {
        path: ':moduleCode',
        data: { workspaceLayout: 'fill', workspaceDensity: 'compact' },
        loadComponent: () =>
          import('./pages/module-browser/module-browser').then((m) => m.ModuleBrowser),
      },
      {
        path: ':moduleCode/:submoduleCode',
        loadComponent: () =>
          import('./pages/module-browser/module-browser').then((m) => m.ModuleBrowser),
      },
    ],
  },
];

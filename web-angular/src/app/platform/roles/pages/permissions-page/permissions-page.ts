import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import {
  ActionButton,
  BooleanField,
  ConfirmationDialog,
  FeedbackState,
  FormContainer,
  OptionSelect,
  PageHeader,
  ScrollViewport,
  TextField,
} from '../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../localization/public-api';
import {
  PermissionWorkspace,
  type PermissionChoice,
  type PermissionKind,
} from '../../state/permission-workspace';
import { roleId } from '../../types/role';

interface PermissionGroup {
  screen: string;
  choices: readonly PermissionChoice[];
}

@Component({
  selector: 'erp-permissions-page',
  providers: [PermissionWorkspace],
  imports: [
    ActionButton,
    BooleanField,
    ConfirmationDialog,
    FeedbackState,
    FormContainer,
    OptionSelect,
    PageHeader,
    ScrollViewport,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './permissions-page.html',
  styleUrl: './permissions-page.scss',
})
export class PermissionsPage {
  readonly workspace = inject(PermissionWorkspace);
  readonly locale = inject(LocalizationRuntime);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  readonly kind: PermissionKind =
    this.route.snapshot.data['permissionKind'] === 'user' ? 'user' : 'role';
  readonly search = signal('');
  readonly module = signal('');
  readonly selectedOnly = signal(false);
  readonly confirmReload = signal(false);
  readonly backPath = this.kind === 'role' ? '/administration/roles' : '/administration/users';
  readonly title = computed(() => {
    const material = this.workspace.material();
    return this.kind === 'user'
      ? this.text('userPermissions.title')
      : material
        ? this.text('roles.permissionsTitle', { role: material.name })
        : this.text('roles.reviewPermissions');
  });
  readonly modules = computed(() => {
    const keys = new Set(this.workspace.material()?.choices.map((choice) => choice.module));
    return [
      { value: '', label: this.text('roles.allModules') },
      ...[...keys].sort().map((key) => ({
        value: key,
        label: this.moduleLabel(key),
      })),
    ];
  });
  readonly groups = computed<readonly PermissionGroup[]>(() => {
    const search = this.search().trim().toLocaleLowerCase();
    const groups = new Map<string, PermissionChoice[]>();
    for (const choice of this.workspace.material()?.choices ?? []) {
      if (this.module() && choice.module !== this.module()) continue;
      if (this.selectedOnly() && !this.workspace.selection().has(choice.key)) continue;
      if (
        search &&
        ![choice.key, this.permissionLabel(choice), this.moduleLabel(choice.module)].some((value) =>
          value.toLocaleLowerCase().includes(search),
        )
      )
        continue;
      const screen =
        this.moduleLabel(choice.module) +
        ' · ' +
        this.localized('roles.permissionResources.' + choice.screen, choice.screen);
      const entries = groups.get(screen) ?? [];
      entries.push(choice);
      groups.set(screen, entries);
    }
    return [...groups]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([screen, choices]) => ({ screen, choices }));
  });

  constructor() {
    void this.locale.loadNamespace('platform-auth');
    effect(() => {
      const id = roleId.safeParse(this.params().get('id'));
      if (id.success) this.workspace.connect(this.kind, id.data);
      else void this.router.navigateByUrl(this.backPath, { replaceUrl: true });
    });
  }

  back(): void {
    void this.router.navigateByUrl(this.backPath);
  }

  reload(): void {
    if (this.workspace.dirty()) this.confirmReload.set(true);
    else this.workspace.reload();
  }

  confirm(): void {
    this.confirmReload.set(false);
    this.workspace.reload();
  }

  permissionLabel(choice: PermissionChoice): string {
    const action = choice.key.split(':')[1] ?? choice.key;
    return this.localized('roles.permissionActions.' + action, action);
  }

  inherited(choice: PermissionChoice): string {
    if (this.kind !== 'user') return '';
    const source = choice.inheritedFrom.length
      ? this.text('userPermissions.inherited', { roles: choice.inheritedFrom.join(', ') })
      : this.text('userPermissions.noInherited');
    const effective =
      this.workspace.selection().has(choice.key) ||
      (choice.effective && choice.inheritedFrom.length > 0);
    return (
      this.text(effective ? 'userPermissions.effective' : 'userPermissions.notGranted') +
      ' · ' +
      source
    );
  }

  moduleLabel(key: string): string {
    const translatedKey: Record<string, string> = {
      acc: 'accounting',
      'point-of-sale': 'pointOfSale',
      'reference-data': 'referenceData',
    };
    return this.localized('roles.businessModules.' + (translatedKey[key] ?? key), key);
  }

  private localized(key: string, fallback: string): string {
    const label = this.text(key);
    return label === key
      ? fallback.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replaceAll('-', ' ')
      : label;
  }

  text(key: string, params: Record<string, string> = {}): string {
    return this.locale.translate(key, 'platform-auth', params);
  }
}

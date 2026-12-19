import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { ActionButton, ActionButtonGroup } from '../../../../../shared/ui/public-api';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { LocalizationRuntime } from '../../../../../platform/localization/public-api';
import { attendanceRawAllowed } from '../../policy.public-api';

type TabId = 'devices' | 'users' | 'punches' | 'pull-runs';

@Component({
  selector: 'erp-attendance-nav',
  imports: [ActionButton, ActionButtonGroup],
  templateUrl: './attendance-nav.html',
  styleUrl: './attendance-nav.scss',
})
export class AttendanceNav {
  readonly active = input.required<TabId>();
  private readonly router = inject(Router);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);

  readonly label = computed(() =>
    this.locale.translate('attendanceDevices.devices', 'hr-attendance'),
  );
  readonly tabs = computed(() => {
    const list: { id: TabId; label: string; href: string }[] = [
      {
        id: 'devices',
        label: this.locale.translate('attendanceDevices.devices', 'hr-attendance'),
        href: '/attendance-devices',
      },
    ];
    if (attendanceRawAllowed(this.auth.readIdentity())) {
      list.push(
        {
          id: 'users',
          label: this.locale.translate('attendanceDevices.rawUsers', 'hr-attendance'),
          href: '/attendance-devices/users',
        },
        {
          id: 'punches',
          label: this.locale.translate('attendanceDevices.rawPunches', 'hr-attendance'),
          href: '/attendance-devices/punches',
        },
        {
          id: 'pull-runs',
          label: this.locale.translate('attendanceDevices.pullRuns', 'hr-attendance'),
          href: '/attendance-devices/pull-runs',
        },
      );
    }
    return list;
  });

  open(href: string): void {
    void this.router.navigateByUrl(href);
  }
}

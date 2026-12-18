import { Component, computed, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import {
  ConfirmationDialog,
  FeedbackState,
  TextField,
  type FieldMessages,
} from '../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../localization/public-api';
import { UserCommandState } from '../../state/user-command-state';
import { userFullName } from '../../types/user';

/** Confirmation for status, session, archive and restore commands (unlock runs directly). */
@Component({
  selector: 'erp-user-command-dialogs',
  imports: [ConfirmationDialog, FeedbackState, FormField, TextField, UiTextPipe],
  templateUrl: './user-command-dialogs.html',
  styleUrl: './user-command-dialogs.scss',
})
export class UserCommandDialogs {
  readonly commands = inject(UserCommandState);
  private readonly locale = inject(LocalizationRuntime);
  readonly open = computed(() => this.commands.active() && this.commands.command() !== 'unlock');
  readonly name = computed(() => {
    const user = this.commands.user();
    return user ? userFullName(user) || user.userName : '';
  });
  readonly copy = computed(() => {
    const user = this.commands.user();
    switch (this.commands.command()) {
      case 'toggle':
        return user?.isDisabled
          ? {
              title: this.core('actions.enable'),
              description: '',
              confirm: this.core('actions.enable'),
              severity: 'success' as const,
            }
          : {
              title: this.core('actions.disable'),
              description: '',
              confirm: this.core('actions.disable'),
              severity: 'warn' as const,
            };
      case 'revoke':
        return {
          title: this.text('revokeSessionsTitle'),
          description: this.text('revokeDescription', { name: this.name() }),
          confirm: this.text('revokeSessions'),
          severity: 'danger' as const,
        };
      case 'archive':
        return {
          title: this.text('archiveTitle'),
          description: this.text('archiveDescription'),
          confirm: this.core('actions.archive'),
          severity: 'warn' as const,
        };
      case 'restore':
        return {
          title: this.text('restoreTitle'),
          description: this.text('restoreDescription'),
          confirm: this.core('actions.restore'),
          severity: 'success' as const,
        };
      default:
        return { title: '', description: '', confirm: '', severity: 'warn' as const };
    }
  });
  readonly feedback = computed(() => {
    const message = this.commands.serverMessage();
    const key = this.commands.feedback();
    return (
      message ||
      (key
        ? this.locale.translate(key, key.startsWith('accountProfile.') ? 'platform-auth' : 'core')
        : '')
    );
  });
  readonly messages = computed<FieldMessages>(() => ({
    required: this.core('validation.required'),
    maxLength: this.core('validation.maxLength', { count: 1000 }),
  }));
  text(key: string, options: Record<string, unknown> = {}): string {
    return this.locale.translate('users.' + key, 'platform-auth', options);
  }
  core(key: string, options: Record<string, unknown> = {}): string {
    return this.locale.translate(key, 'core', options);
  }
}

import { InjectionToken } from '@angular/core';
import type { Session } from '../auth/session.public-api';
import { translationAllowed } from './language-translation-access';

export const TRANSLATION_TARGET = new InjectionToken<'system' | 'company'>('UI text scope', {
  factory: () => 'system',
});

export function canReadTranslations(actor: Session | null, target: 'system' | 'company'): boolean {
  if (target === 'system') return translationAllowed(actor);
  return (
    !!actor?.tenantId &&
    actor.sessionScope !== 'system' &&
    !actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin') &&
    actor.permissions.includes('CompanyLocalizations:View')
  );
}

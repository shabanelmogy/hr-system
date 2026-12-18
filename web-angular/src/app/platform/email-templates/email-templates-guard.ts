import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthSession } from '../auth/session.public-api';
import { emailTemplateAllowed } from './types/email-template';

export const emailTemplatesGuard: CanActivateFn = () =>
  emailTemplateAllowed(inject(AuthSession).readIdentity()) || inject(Router).parseUrl('/home');

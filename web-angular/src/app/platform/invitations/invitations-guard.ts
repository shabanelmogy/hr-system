import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthSession } from '../auth/session.public-api';
import { invitationsReadAllowed } from './types/invitation';

export const invitationsGuard: CanActivateFn = () =>
  invitationsReadAllowed(inject(AuthSession).readIdentity()) || inject(Router).parseUrl('/home');

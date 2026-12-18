import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthSession } from '../auth/session.public-api';
import { usersReadAllowed } from './types/user';

export const usersGuard: CanActivateFn = () =>
  usersReadAllowed(inject(AuthSession).readIdentity()) || inject(Router).parseUrl('/home');

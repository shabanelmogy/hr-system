import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthSession } from '../../../../platform/auth/session.public-api';
import { countryReadAllowed } from './types/country';
export const countryRouteGuard: CanActivateFn = () =>
  countryReadAllowed(inject(AuthSession).readIdentity()) || inject(Router).parseUrl('/home');

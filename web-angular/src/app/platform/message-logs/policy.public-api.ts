import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthSession } from '../auth/session.public-api';
import { messageLogsAllowed } from './types/message-log';

export { messageLogsAllowed };
export const messageLogsGuard: CanActivateFn = () =>
  messageLogsAllowed(inject(AuthSession).readIdentity()) || inject(Router).parseUrl('/home');

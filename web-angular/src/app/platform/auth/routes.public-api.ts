import type { Routes } from '@angular/router';

export const publicAuthRoutes: Routes = [
  {
    path: 'login',
    title: 'Login | ERP System',
    loadComponent: () => import('./pages/login-page/login-page').then((module) => module.LoginPage),
  },
  {
    path: 'forgetPassword',
    loadComponent: () =>
      import('./pages/password-request-page/password-request-page').then(
        (module) => module.PasswordRequestPage,
      ),
  },
  {
    path: 'forget-password',
    loadComponent: () =>
      import('./pages/password-request-page/password-request-page').then(
        (module) => module.PasswordRequestPage,
      ),
  },
  {
    path: 'accept-invitation',
    title: 'Accept Invitation | ERP System',
    loadComponent: () =>
      import('./pages/accept-invitation-page/accept-invitation-page').then(
        (module) => module.AcceptInvitationPage,
      ),
  },
  {
    path: 'reset-password',
    title: 'Reset Password | ERP System',
    loadComponent: () =>
      import('./pages/reset-password-page/reset-password-page').then(
        (module) => module.ResetPasswordPage,
      ),
  },
  {
    path: 'confirm-email',
    title: 'Email Confirmation | ERP System',
    loadComponent: () =>
      import('./pages/confirm-email-page/confirm-email-page').then(
        (module) => module.ConfirmEmailPage,
      ),
  },
  {
    path: 'resend-email-confirmation',
    title: 'Resend Email Confirmation | ERP System',
    loadComponent: () =>
      import('./pages/resend-email-confirmation-page/resend-email-confirmation-page').then(
        (module) => module.ResendEmailConfirmationPage,
      ),
  },
  {
    path: 'register',
    title: 'Register | ERP System',
    loadComponent: () =>
      import('./pages/register-page/register-page').then((module) => module.RegisterPage),
  },
];

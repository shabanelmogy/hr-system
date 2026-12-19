import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { serveAngularFixtureBuild } from './angular-build-browser-fixture.mjs';

/** Public anonymous auth flows: accept-invitation, reset-password, confirm-email, resend-email-confirmation, register, forget-password. */
const root = path.resolve(import.meta.dirname, '..');
const origin = process.env.ANGULAR_PREVIEW_ORIGIN ?? 'https://localhost:4220';
const api = process.env.ANGULAR_API_ORIGIN ?? 'https://shabanhrms.runasp.net';
const output = path.resolve(root, '../.codex-tmp/angular-public-auth');
fs.mkdirSync(output, { recursive: true });
const authResource = JSON.parse(
  fs.readFileSync(path.join(root, 'src/locales/generated/platform-auth.json'), 'utf8'),
);
const coreResource = JSON.parse(
  fs.readFileSync(path.join(root, 'src/locales/generated/core.json'), 'utf8'),
);
const browser = await chromium.launch({ headless: true });
const results = [];
try {
  for (const language of ['en', 'ar']) {
    const authText = authResource[language];
    const coreText = coreResource[language];
    for (const width of [390, 1440]) {
      const context = await browser.newContext({
        ignoreHTTPSErrors: true,
        reducedMotion: 'reduce',
        viewport: { width, height: 844 },
      });
      await serveAngularFixtureBuild(context, root, origin);
      await context.addCookies(
        Object.entries({ i18next: language, currentMode: 'light', themePalette: 'green' }).map(
          ([name, value]) => ({ name, value, url: origin }),
        ),
      );
      const posts = [];
      const errors = [];
      await context.route('**/api/**', async (route) => {
        const request = route.request();
        const url = new URL(request.url());
        assert.equal(url.origin, api);
        if (request.method() === 'POST') {
          posts.push({
            path: url.pathname,
            body: request.postDataJSON(),
            headers: request.headers(),
          });
          await route.fulfill({ status: 204, body: '' });
          return;
        }
        await route.fulfill({ status: 404, body: '{}' });
      });
      const page = await context.newPage();
      page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(`console: ${message.text()}`);
      });
      let stage = 'init';
      try {
        // 1. Accept invitation (invalid then valid)
        stage = 'accept-invitation-invalid';
        await page.goto(`${origin}/accept-invitation`, { waitUntil: 'networkidle' });
        await expect(page.getByText(authText['auth.invalidInvitationLink'])).toBeVisible();

        stage = 'accept-invitation-valid';
        await page.goto(
          `${origin}/accept-invitation?invitationId=11111111-1111-1111-1111-111111111111&token=tok-1`,
          { waitUntil: 'networkidle' },
        );
        const invPasswords = page.locator('input[type="password"]');
        await invPasswords.nth(0).fill('Strong!123');
        await invPasswords.nth(1).fill('Strong!123');
        await page.getByRole('button', { name: authText['auth.activateAccount'] }).click();
        await expect(page.getByText(authText['auth.invitationAccepted'])).toBeVisible();
        assert.ok(posts.some((p) => p.path.endsWith('/account-invitations/accept')));

        // 2. Reset password (invalid then valid)
        stage = 'reset-password-invalid';
        await page.goto(`${origin}/reset-password`, { waitUntil: 'networkidle' });
        await expect(page.getByText(authText['auth.invalidResetLink'])).toBeVisible();

        stage = 'reset-password-valid';
        await page.goto(`${origin}/reset-password?email=user%40example.test&code=code-1`, {
          waitUntil: 'networkidle',
        });
        const resetPasswords = page.locator('input[type="password"]');
        await resetPasswords.nth(0).fill('Strong!123');
        await resetPasswords.nth(1).fill('Strong!123');
        await page.getByRole('button', { name: authText['auth.resetPassword'] }).click();
        await expect(page.getByText(coreText['messages.success'])).toBeVisible();
        assert.ok(posts.some((p) => p.path.endsWith('/auth/resetPassword')));

        // 3. Confirm email (invalid then valid)
        stage = 'confirm-email-invalid';
        await page.goto(`${origin}/confirm-email`, { waitUntil: 'networkidle' });
        await expect(page.getByText(authText['auth.invalidEmailConfirmationLink'])).toBeVisible();

        stage = 'confirm-email-valid';
        await page.goto(`${origin}/confirm-email?userId=u-1&code=ok`, { waitUntil: 'networkidle' });
        await expect(page.getByText(authText['auth.emailConfirmed'])).toBeVisible();
        assert.ok(posts.some((p) => p.path.endsWith('/auth/confirmEmail')));

        // 4. Resend email confirmation
        stage = 'resend-email-confirmation';
        await page.goto(`${origin}/resend-email-confirmation`, { waitUntil: 'networkidle' });
        await page.locator('input[type="email"]').fill('user@example.test');
        await page.getByRole('button', { name: authText['auth.resendConfirmation'] }).click();
        await expect(page.getByText(authText['auth.confirmationEmailSent'])).toBeVisible();
        const resendPost = posts.find((p) => p.path.endsWith('/auth/resendConfirmationEmail'));
        assert.ok(resendPost);
        assert.equal(resendPost.headers['returnurl'], 'emailConfirmed');

        // 5. Register
        stage = 'register';
        await page.goto(`${origin}/register`, { waitUntil: 'networkidle' });
        const inputs = page.locator('input');
        await inputs.nth(0).fill('Ada');
        await inputs.nth(1).fill('Lovelace');
        await inputs.nth(2).fill('adalove');
        await inputs.nth(3).fill('ada@example.test');
        await inputs.nth(4).fill('Strong!123');
        await inputs.nth(5).fill('Strong!123');
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1,
        );
        assert.equal(overflow, false, `Horizontal overflow on /register (${language}/${width})`);
        await page.screenshot({ path: path.join(output, `${language}-${width}-register.png`) });
        await page.getByRole('button', { name: authText['auth.register'] }).click();
        await expect(page.getByText(authText['auth.registerSuccess'])).toBeVisible();
        assert.ok(posts.some((p) => p.path.endsWith('/auth/register')));

        // 6. forget-password alias route
        stage = 'forget-password';
        await page.goto(`${origin}/forget-password`, { waitUntil: 'networkidle' });
        await expect(
          page.getByRole('button', { name: authText['auth.resetPassword'] }),
        ).toBeVisible();

        assert.deepEqual(errors, []);
        results.push({ language, width, postCount: posts.length });
      } catch (error) {
        await page.screenshot({ path: path.join(output, `${language}-${width}-failure.png`) });
        throw Error(`PublicAuth ${language}/${width} at ${stage}: ${error}\n${errors.join('\n')}`, {
          cause: error,
        });
      } finally {
        await context.close();
      }
      console.log(`PublicAuth passed ${language}/${width}`);
    }
  }
} finally {
  await browser.close();
}
fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(results, null, 2) + '\n');

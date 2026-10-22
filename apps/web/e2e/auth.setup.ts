import { mkdirSync } from 'node:fs';
import { test as setup } from '@playwright/test';
import { E2E_USER, seedWorkoutUser } from './seed';

const AUTH_FILE = 'e2e/.auth/user.json';

// Seeds the E2E user (+ assessment + plan) and saves an authenticated
// storageState the other projects reuse.
setup('seed data and authenticate', async ({ page, request }) => {
  await seedWorkoutUser(request);

  await page.goto('/login');
  await page.getByLabel('Email').fill(E2E_USER.email);
  await page.getByLabel('Password').fill(E2E_USER.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL('**/dashboard');

  mkdirSync('e2e/.auth', { recursive: true });
  await page.context().storageState({ path: AUTH_FILE });
});

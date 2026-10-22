import { test, expect } from '@playwright/test';

test.describe('Workout experience', () => {
  test('protects /workouts from anonymous users', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await ctx.newPage();
    await page.goto('/workouts');
    await expect(page).toHaveURL(/\/login/);
    await ctx.close();
  });

  test('shows the plan and never leaks internal engine metrics', async ({ page }) => {
    await page.goto('/workouts');
    await expect(page.getByRole('heading', { name: 'Workouts' })).toBeVisible();
    await expect(page.getByText('Your workout plan')).toBeVisible();
    // Decision #8: no engine internals in the UI.
    await expect(page.getByText(/deterministic@/i)).toHaveCount(0);
    await expect(page.getByText(/quality score/i)).toHaveCount(0);
    await expect(page.getByText(/recovery score/i)).toHaveCount(0);
  });

  test('regenerate → complete a session → history reflects versions', async ({ page }) => {
    await page.goto('/workouts');
    await expect(page.getByText('Your workout plan')).toBeVisible();

    // Regenerate (pessimistic) → fresh scheduled sessions for a new version.
    await page.getByRole('button', { name: 'Regenerate' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Regenerate' }).click();
    await expect(dialog).toBeHidden();

    // Reload for a clean read of the new version's (all-scheduled) sessions,
    // avoiding a race with the post-regeneration refetch.
    await page.goto('/workouts');
    await page.getByText('This week', { exact: false }).waitFor();
    const firstSession = page.locator('a[href*="/workouts/sessions/"]').first();
    await expect(firstSession).toBeVisible();
    await firstSession.click();

    // The session is scheduled → the control is enabled; mark it complete (one-way).
    const markComplete = page.getByRole('button', { name: 'Mark complete' });
    await expect(markComplete).toBeEnabled();
    await markComplete.click();
    await expect(page.getByText('Completed', { exact: true })).toBeVisible();
    await expect(markComplete).toBeDisabled();

    // History shows at least one version (newest first).
    await page.goto('/workouts/history');
    await expect(page.getByRole('heading', { name: 'Workout history' })).toBeVisible();
    await expect(page.getByText(/Version \d+/).first()).toBeVisible();
  });

  test('full program view shows weeks with a deload marker', async ({ page }) => {
    await page.goto('/workouts/plan');
    await expect(page.getByRole('tab', { name: /Week 1/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /deload/i })).toBeVisible();
  });
});

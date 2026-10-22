import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const SEVERE = new Set(['serious', 'critical']);

async function scan(page: import('@playwright/test').Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  return results.violations.filter((v) => SEVERE.has(v.impact ?? ''));
}

test.describe('Accessibility (axe, WCAG 2 A/AA)', () => {
  test('workout dashboard has no serious/critical violations', async ({ page }) => {
    await page.goto('/workouts');
    await expect(page.getByText('Your workout plan')).toBeVisible();
    const violations = await scan(page);
    expect(violations, JSON.stringify(violations.map((v) => v.id))).toEqual([]);
  });

  test('active plan has no serious/critical violations', async ({ page }) => {
    await page.goto('/workouts/plan');
    await expect(page.getByRole('tab', { name: /Week 1/ })).toBeVisible();
    const violations = await scan(page);
    expect(violations, JSON.stringify(violations.map((v) => v.id))).toEqual([]);
  });

  test('history has no serious/critical violations', async ({ page }) => {
    await page.goto('/workouts/history');
    await expect(page.getByRole('heading', { name: 'Workout history' })).toBeVisible();
    const violations = await scan(page);
    expect(violations, JSON.stringify(violations.map((v) => v.id))).toEqual([]);
  });
});

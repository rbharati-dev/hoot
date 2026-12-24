import type { Page } from '@playwright/test';

// The menu has four places: Today, My Story, Play, Explore. News, health, the
// memories and reflections are under Explore; saved things, progress and help
// are under Settings.
const TILE: Record<string, string> = { News: 'News', Health: 'Health', Memories: 'Your years', Reflections: 'Reflections' };
const wide = (page: Page) => (page.viewportSize()?.width ?? 1280) >= 760;
export const menu = (page: Page) => page.getByRole('navigation', { name: wide(page) ? 'Main' : 'Hoot', exact: true });

export async function openSettings(page: Page, label = 'Settings') {
  await page.locator(wide(page) ? '.side-nav' : '.topbar').getByRole('button', { name: label }).click();
}
export async function openPage(page: Page, name: 'News' | 'Health' | 'Memories' | 'Reflections' | 'Saved' | 'Progress' | 'Help') {
  if (TILE[name]) {
    await menu(page).getByRole('button', { name: 'Explore' }).click();
    await page.locator('.explore-grid').getByRole('button', { name: TILE[name] }).click();
  } else {
    await openSettings(page);
    await page.locator('.settings-links').getByRole('button', { name: name === 'Progress' ? 'My progress' : name }).click();
  }
}

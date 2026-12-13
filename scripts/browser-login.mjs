import { errors, expect } from '@playwright/test';

// The initial manual button is visible before getPublicUsers() finishes.
// Clicking it early exposes a form that the pending lookup can reset or hide.
// Wait for the automatically shown form or rendered public-user cards first.
export async function waitForManualLogin(page, { timeout = 30_000 } = {}) {
    const username = page.locator('#txtManualName');
    const manualButton = page.locator('.btnManual');
    const publicUser = page.locator('#divUsers .card').first();
    await expect.poll(async () => {
        if (await username.isVisible()) return true;
        if (await publicUser.isVisible() && await manualButton.isVisible()) {
            try {
                await manualButton.click({ timeout: Math.min(1000, timeout) });
            } catch (error) {
                // The button can disappear as Jellyfin automatically reveals
                // the form. Only that actionability timeout is retried; other
                // browser errors and all subsequent test assertions propagate.
                if (!(error instanceof errors.TimeoutError)) throw error;
            }
        }
        return username.isVisible();
    }, {
        timeout,
        intervals: [50, 100, 250],
        message: 'Native Jellyfin manual sign-in form becomes visible'
    }).toBe(true);
}

// A login redirect query can contain /home without leaving the login route.
export function isNativeHomeUrl(url) {
    return /^#\/?home(?:\?|$)/.test(url.hash);
}

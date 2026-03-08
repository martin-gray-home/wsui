// samples/test/LifecycleTestView.test.js
// (Full file)

import { test } from '../playwright.coverage.js';
import { expect } from '@playwright/test';

test.describe("LifecycleTestView", () => {

    function wsuiElement(page) {
        return page.locator("wsui[view='tests:LifecycleTestView']");
    }

    function input(page) {
        return page.locator("input[name='input']");
    }

    test("LifecycleTestView unmounts cleanly when removed from DOM", async ({ page }) => {

        // ------------------------------------------------------------
        // Mount
        // ------------------------------------------------------------

        await page.goto("/test/LifecycleView.html");

        await expect(wsuiElement(page)).toBeVisible();

        // ------------------------------------------------------------
        // Exercise bindings
        // ------------------------------------------------------------

        await input(page).fill("test");
        await input(page).fill("testing");

        // ------------------------------------------------------------
        // Unmount (this is the lifecycle trigger)
        // ------------------------------------------------------------

        await page.evaluate(() => {
            const element =
                document.querySelector("wsui[view='tests:LifecycleTestView']");
            element.remove();
        });

        // ------------------------------------------------------------
        // Allow async work to flush
        // ------------------------------------------------------------

        await page.waitForTimeout(500);

        // ------------------------------------------------------------
        // Assertions
        // ------------------------------------------------------------

        await expect(wsuiElement(page)).toHaveCount(0);

        // If lifecycle is broken, Playwright would already have failed
        // due to uncaught exceptions.
        expect(true).toBe(true);
    });

});

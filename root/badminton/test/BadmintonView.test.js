import { test } from '../playwright.coverage.js';
import { expect } from "@playwright/test";

test.describe("BadmintonView", () => {

    function element(page, name) {
        let result = page.locator(`[name="${name}"]`);
        if (result) {
            return result
        }
        result = page.locator(`[id="${name}"]`);
        if (result) {
            return result
        }
        return page.locator(name)
    }

    test("loads main view and shows Home page by default", async ({ page }) => {
        await page.goto("/badminton/test/BadmintonView.html");

        // Root custom element exists
        await expect(page.locator("badminton-main-view")).toBeVisible();

        // Navigation links exist
        await expect(element(page, "home")).toBeVisible();
        await expect(element(page, "about")).toBeVisible();
        await expect(element(page, "rankings")).toBeVisible();
        await expect(element(page, "members")).toBeVisible();

        // Home content visible by default
        await expect(element("badminton")).toContainText("Home");
    });

    test("clicking navigation swaps content without reload", async ({ page }) => {
        await page.goto("/badminton/test/BadmintonView");

        await element(page, "about").click();

        // Assert page container updated
        await expect(element("main")).toContainText("About");

        await element(page, "sessions").click();
        await expect(element("main")).toContainText("Sessions");
    });
});
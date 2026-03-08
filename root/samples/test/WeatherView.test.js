//import { test, expect } from '@playwright/test';
import { test } from '../playwright.coverage.js';

test.describe("WeatherView", () => {
    function element(page, name) {
        return page.locator(`[name="${name}"]`)
    }


    test("WeatherView loads and renders current weather", async ({ page }) => {
        await page.goto("/test/WeatherView.html");

        await element(page, "forecastList").isHidden()

        await element(page, "locationInput").fill("Sydney")

        await element(page, "refreshForecast").click()

        await element(page, "forecastList").isVisible()

        await element(page, "locationInput").fill("Paris")

        await element(page, "refreshForecast").click()

        await element(page, "forecastList").isVisible()
    });

});

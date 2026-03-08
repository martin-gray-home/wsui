import { test as baseTest } from "@playwright/test";
import { expect } from "@playwright/test";
import fs from "fs";
import path from "path";

export const test = baseTest.extend({

    page: async ({ page }, use, testInfo) => {

        // -----------------------------------------------------------------
        // Start JS coverage before the test runs
        // -----------------------------------------------------------------
        await page.coverage.startJSCoverage({
            resetOnNavigation: false,
            reportAnonymousScripts: false,
        });

        await use(page);

        // -----------------------------------------------------------------
        // Stop coverage after the test completes
        // -----------------------------------------------------------------
        const jsCoverage = await page.coverage.stopJSCoverage();

        // -----------------------------------------------------------------
        // Persist coverage per test
        // -----------------------------------------------------------------
        const coverageRootDirectory = path.resolve(
            testInfo.project.outputDir,
            "coverage",
            testInfo.titlePath.join("__")
        );

        fs.mkdirSync(coverageRootDirectory, { recursive: true });

        const coverageFilePath = path.join(
            coverageRootDirectory,
            "coverage.json"
        );

        fs.writeFileSync(
            coverageFilePath,
            JSON.stringify(jsCoverage, null, 2),
            "utf-8"
        );
    },
});

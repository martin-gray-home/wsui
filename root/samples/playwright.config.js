import { defineConfig } from '@playwright/test';

const webServerPort = "4173"
const webServerUrl = `http://localhost:${webServerPort}`

export default defineConfig({
    testDir: './test',
    outputDir: './test/results',
    testMatch: ['**/*.test.js'],
    timeout: 600_000,

    // globalSetup: "./playwright.setup.js",
    // globalTeardown: "./playwright.teardown.js",

    webServer: {
        command: `npx serve . -l ${webServerPort}`,

        url: webServerUrl,
        reuseExistingServer: true,
    },

    use: {
        baseURL: webServerUrl,
        headless: false,
        viewport: { width: 1280, height: 900 },
    },

    reporter: [
        ['list'],
        ['html', { outputFolder: './test/results/html', open: 'never' }]
    ]

});
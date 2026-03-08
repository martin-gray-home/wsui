// samples/test/Mocking.js

import * as wsui from "@wsui/wsui";

/**
 * Centralised API mocking for WSUI sample/test pages.
 *
 * Usage:
 *   await Mocking.install();
 */
export class Mocking {

    static async install() {
        const { OpenApiResponder } = wsui;

        // ------------------------------------------------------------
        // Weather API responder
        // ------------------------------------------------------------

        const weatherResponder = new OpenApiResponder();
        await weatherResponder.loadOpenApiSpecification("../src/weather/api/weather.json");
        globalThis.fetch = weatherResponder.intercept(globalThis.fetch);

        // ------------------------------------------------------------
        // Geocode API responder
        // ------------------------------------------------------------

        const geocodeResponder = new OpenApiResponder();
        await geocodeResponder.loadOpenApiSpecification("../src/weather/api/geocode.json");

        geocodeResponder.setOperationOverride("getGeocode", ({ q }) => {
            return {
                documentation: "https://opencagedata.com/api",
                results: [
                    {
                        formatted: "London, United Kingdom",
                        geometry: {
                            lat: 51.5074,
                            lng: -0.1278
                        },
                        components: {
                            city: "London",
                            country: "United Kingdom",
                            country_code: "gb"
                        }
                    }
                ],
                status: {
                    code: 200,
                    message: "OK"
                },
                total_results: 1
            };
        });

        globalThis.fetch = geocodeResponder.intercept(globalThis.fetch);
    }
}

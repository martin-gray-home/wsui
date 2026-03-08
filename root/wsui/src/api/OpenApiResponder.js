// wsui/ApiResponder.js
// Non-breaking 2025-12 edition
// FIX: All mocked responses now conform to Fetch Response contract

export class OpenApiResponder {

    /** @type {any} */
    loadedApiDocument;

    /** @type {Record<string, { httpVerb: string, pathPattern: string, regex: RegExp, operationDefinition: any }>} */
    operationRoutingTable;

    /** @type {Record<string, Function>} */
    operationOverrideFunctions;

    /** @type {number} */
    simulatedNetworkLatencyMilliseconds;


    constructor() {
        this.loadedApiDocument = null;

        /** @type {Record<string, { httpVerb: string, pathPattern: string, regex: RegExp, operationDefinition: any }>} */
        this.operationRoutingTable = {};

        /** @type {Record<string, Function>} */
        this.operationOverrideFunctions = {};

        this.simulatedNetworkLatencyMilliseconds = 1000;
    }

    // ---------------------------------------------------------------------
    // FETCH INTERCEPTOR
    // ---------------------------------------------------------------------

    /** @param {string} requestUrl */
    canHandle(requestUrl) {
        try {
            const url = new URL(requestUrl, location.origin).toString();

            for (const entry of Object.values(this.operationRoutingTable)) {
                if (url.includes(entry.pathPattern)) {
                    return true;
                }
            }
            return false;

        } catch {
            return false;
        }
    }

    /** @param {typeof fetch} previousFetch */
    createInterceptor(previousFetch) {
        const responder = this;

        /**
         * @param {RequestInfo | URL} url
         * @param {RequestInit} [options]
         */
        return async function interceptedFetch(url, options = {}) {

            if (responder.canHandle(String(url))) {
                const route = responder.findRoute(String(url));

                if (route) {
                    const { operationId } = route;
                    const u = new URL(String(url), location.origin);

                    /** @type {Record<string,string>} */
                    const parameters = {};
                    u.searchParams.forEach((value, key) => {
                        parameters[key] = value;
                    });

                    return responder.respondToRequest(
                        String(url),
                        options,
                        { operationId, parameters }
                    );
                }
            }

            return previousFetch(url, options);
        };
    }

    /** @param {typeof fetch} previousFetch */
    intercept(previousFetch) {
        return this.createInterceptor(previousFetch);
    }

    // ---------------------------------------------------------------------
    // ROUTING
    // ---------------------------------------------------------------------

    /** @param {string} requestUrl */
    findRoute(requestUrl) {
        try {
            const url = new URL(requestUrl, location.origin).toString();

            for (const [operationId, entry] of /** @type {[string, any][]} */ (Object.entries(this.operationRoutingTable))) {
                if (url.includes(entry.pathPattern)) {
                    return { operationId, entry };
                }
            }

            return null;

        } catch {
            return null;
        }
    }

    // ---------------------------------------------------------------------
    // OPENAPI LOADING
    // ---------------------------------------------------------------------

    /** @param {string | URL} documentUrl */
    async loadOpenApiSpecification(documentUrl) {
        const response = await fetch(documentUrl, {
            headers: { "Content-Type": "application/json" }
        });

        this.loadedApiDocument = await response.json();
        this.buildOperationRoutingTable();

        return this;
    }

    buildOperationRoutingTable() {
        /** @type {Record<string, { httpVerb: string, pathPattern: string, regex: RegExp, operationDefinition: any }>} */
        this.operationRoutingTable = {};

        if (!this.loadedApiDocument?.paths) return;

        for (const [pathPattern, verbs] of /** @type {[string, Record<string, any>][]} */ (Object.entries(this.loadedApiDocument.paths))) {
            for (const [verb, operationDefinition] of /** @type {[string, any][]} */ (Object.entries(verbs))) {

                const operationId = operationDefinition.operationId;
                if (!operationId) continue;

                const regex = new RegExp(
                    "^" +
                    pathPattern
                        .replace(/\//g, "\\/")
                        .replace(/{[^}]+}/g, "([^/]+)") +
                    "$"
                );

                this.operationRoutingTable[operationId] = {
                    httpVerb: verb.toUpperCase(),
                    pathPattern,
                    regex,
                    operationDefinition
                };
            }
        }
    }

    /**
     * @param {string} operationId
     * @param {Function} overrideFunction
     */
    setOperationOverride(operationId, overrideFunction) {
        this.operationOverrideFunctions[operationId] = overrideFunction;
        return this;
    }

    /** @param {number} milliseconds */
    setSimulatedNetworkLatency(milliseconds) {
        this.simulatedNetworkLatencyMilliseconds = milliseconds;
        return this;
    }

    // ---------------------------------------------------------------------
    // RESPONSE CREATION
    // ---------------------------------------------------------------------

    /**
     * @param {{ ok?: boolean, status?: number, statusText?: string, payload?: any }} options
     */
    createMockResponse({
                           ok = true,
                           status = 200,
                           statusText = "OK",
                           payload = null
                       }) {
        return {
            ok,
            status,
            statusText,
            json: async () => payload
        };
    }

    // ---------------------------------------------------------------------
    // REQUEST HANDLING
    // ---------------------------------------------------------------------

    /**
     * @param {string} targetUrl
     * @param {RequestInit} requestOptions
     * @param {{ operationId?: string, parameters?: any }} operationMetadata
     */
    async respondToRequest(targetUrl, requestOptions, operationMetadata = {}) {

        if (this.simulatedNetworkLatencyMilliseconds > 0) {
            await new Promise(resolve =>
                setTimeout(resolve, this.simulatedNetworkLatencyMilliseconds)
            );
        }

        const operationId = operationMetadata.operationId;
        if (!operationId) {
            throw new Error(
                "ApiResponder: operationId missing in request metadata."
            );
        }

        const routingEntry = this.operationRoutingTable[operationId];
        if (!routingEntry) {
            throw new Error(
                `ApiResponder: Unknown operationId '${operationId}'.`
            );
        }

        const parameters = operationMetadata.parameters || {};
        const operationDefinition = routingEntry.operationDefinition;

        const overrideFn = this.operationOverrideFunctions[operationId];
        if (overrideFn) {
            const payload = overrideFn(parameters);
            return this.createMockResponse({ payload });
        }

        const successResponse = this.getSuccessResponse(operationDefinition);
        if (!successResponse) {
            return this.createMockResponse({
                payload: { mock: true, note: "No responses defined", operationId, parameters }
            });
        }

        const mediaInfo = this.getJsonMedia(successResponse);
        if (!mediaInfo) {
            return this.createMockResponse({
                payload: { mock: true, note: "No JSON media", operationId, parameters }
            });
        }

        const { mediaObject } = mediaInfo;

        const exampleFromResponse = this.extractExampleFromMedia(mediaObject);
        if (exampleFromResponse.hasExample) {
            return this.createMockResponse({ payload: exampleFromResponse.value });
        }

        const schema = mediaObject.schema;
        if (!schema) {
            return this.createMockResponse({
                payload: { mock: true, note: "No schema", operationId, parameters }
            });
        }

        const payload = this.generateMockFromSchema(schema);
        return this.createMockResponse({ payload });
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    /** @param {any} operationDefinition */
    getSuccessResponse(operationDefinition) {
        const responses = operationDefinition.responses || {};
        if (responses["200"]) return responses["200"];
        if (responses["201"]) return responses["201"];

        const twoXX = Object.keys(responses).find(code => /^2\d\d$/.test(code));
        if (twoXX) return responses[twoXX];
        if (responses.default) return responses.default;
        return null;
    }

    /** @param {any} response */
    getJsonMedia(response) {
        const content = response.content;
        if (!content) return null;

        if (content["application/json"]) {
            return { mediaType: "application/json", mediaObject: content["application/json"] };
        }

        const jsonLikeKey = Object.keys(content).find(k => k.toLowerCase().includes("json"));
        if (jsonLikeKey) {
            return { mediaType: jsonLikeKey, mediaObject: content[jsonLikeKey] };
        }

        const firstKey = Object.keys(content)[0];
        if (!firstKey) return null;

        return { mediaType: firstKey, mediaObject: content[firstKey] };
    }

    /** @param {any} mediaObject */
    extractExampleFromMedia(mediaObject) {
        if (!mediaObject) return { hasExample: false, value: null };

        if (mediaObject.example !== undefined) {
            return { hasExample: true, value: mediaObject.example };
        }

        if (mediaObject.examples) {
            const keys = Object.keys(mediaObject.examples);
            if (keys.length > 0) {
                const ex = mediaObject.examples[keys[0]];
                return { hasExample: true, value: ex?.value ?? ex };
            }
        }

        return { hasExample: false, value: null };
    }

    /** @param {any} schema */
    resolveSchema(schema) {
        if (!schema || !schema.$ref) return schema || {};

        const ref = schema.$ref;
        if (!ref.startsWith("#/")) return schema;

        let current = this.loadedApiDocument;
        for (const part of ref.slice(2).split("/")) {
            current = current?.[part];
            if (!current) return schema;
        }
        return current;
    }

    /** @param {any} schema @returns {any} */
    generateMockFromSchema(schema) {
        const resolved = this.resolveSchema(schema);

        if (resolved.example !== undefined) return resolved.example;
        if (resolved.default !== undefined) return resolved.default;
        if (resolved.oneOf) return this.generateMockFromSchema(resolved.oneOf[0]);
        if (resolved.anyOf) return this.generateMockFromSchema(resolved.anyOf[0]);
        if (resolved.allOf) return this.generateMockFromSchema(resolved.allOf[0]);
        if (resolved.enum) return resolved.enum[0];

        switch (resolved.type) {
            case "object": {
                /** @type {Record<string, any>} */
                const out = {};
                for (const [k, v] of Object.entries(resolved.properties || {})) {
                    out[k] = this.generateMockFromSchema(v);
                }
                return out;
            }
            case "array":
                return [this.generateMockFromSchema(resolved.items || {})];
            case "number":
            case "integer":
                return 0;
            case "boolean":
                return true;
            case "string":
                return "string";
            default:
                return {};
        }
    }
}

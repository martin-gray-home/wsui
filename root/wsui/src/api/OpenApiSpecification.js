// wsui/src/api/OpenApiSpecification.js

import { Checkpoint } from "../core/Checkpoint.js";

/**
 * @typedef {object} OpenApiParameterSpec
 * @property {string} name
 * @property {boolean} [required]
 */

/**
 * @typedef {object} OpenApiResponseSpec
 * @property {Record<string, unknown>} [content]
 */

/**
 * @typedef {object} OpenApiOperationSpec
 * @property {string} [operationId]
 * @property {OpenApiParameterSpec[]} [parameters]
 * @property {Record<string, OpenApiResponseSpec>} [responses]
 */

/**
 * @typedef {Record<string, OpenApiOperationSpec>} OpenApiMethodMap
 */

/**
 * @typedef {object} OpenApiDocument
 * @property {Record<string, OpenApiMethodMap>} [paths]
 */

/**
 * @typedef {object} OperationEntry
 * @property {string} pathKey
 * @property {string} methodName
 * @property {OpenApiOperationSpec} spec
 */

/**
 * @typedef {object} OpenApiValidationOptions
 * @property {boolean} validateRequests
 * @property {boolean} validateResponses
 * @property {boolean} allowNonCompliantResponses
 */

/**
 * @typedef {object} PayloadParser
 * @property {(contentType: string) => boolean} supports
 * @property {(response: Response) => Promise<unknown>} parse
 */

export class OpenApiSpecification {

    /** @type {URL} */
    specificationPath;

    /** @type {URL} */
    apiRootUrl;

    /** @type {Record<string, OperationEntry>} */
    operationById;

    /** @type {OpenApiDocument | undefined} */
    apiDocument;

    /** @type {OpenApiValidationOptions} */
    validationOptions;

    /** @type {PayloadParser[]} */
    payloadParsers;

    constructor() {
        this.specificationPath = new URL(".", location.href);
        this.apiRootUrl = new URL(".", location.href);
        this.operationById = {};
        this.apiDocument = undefined;

        this.validationOptions = {
            validateRequests: true,
            validateResponses: true,
            allowNonCompliantResponses: true
        };

        this.payloadParsers = [];

        this.registerDefaultJsonParser();
    }

    /**
     * Register a payload parser.
     * Parsers are evaluated in registration order.
     * @param {PayloadParser} parser
     */
    registerPayloadParser(parser) {
        this.payloadParsers.push(parser);
    }

    /**
     * Default JSON parser (preserves previous behaviour).
     */
    registerDefaultJsonParser() {
        this.registerPayloadParser({
            supports: (contentType) =>
                contentType.includes("application/json")
                || contentType.includes("+json")
                || contentType === "",
            parse: async (response) => {
                try {
                    return await response.json();
                } catch (error) {
                    Checkpoint.absorb("JSON parse failed", error);
                    return {};
                }
            }
        });
    }

    /**
     * @param {URL} path
     * @param {URL} apiRootUrl
     * @returns {Promise<OpenApiSpecification>}
     */
    async loadSpecification(path, apiRootUrl) {

        const response = await fetch(path);
        /** @type {unknown} */
        const json = await response.json();

        Checkpoint.invariant(
            !!json && typeof json === "object",
            "Invalid OpenAPI document"
        );

        const document = /** @type {OpenApiDocument} */ (json);

        this.specificationPath = path;
        this.apiRootUrl = apiRootUrl;
        this.apiDocument = document;
        this.operationById = this.buildOperationIdIndex(document);

        return this;
    }

    /**
     * @param {string} operationId
     * @returns {OperationEntry}
     */
    getOperation(operationId) {
        const entry = this.operationById[operationId];

        Checkpoint.invariant(
            !!entry,
            `Unknown OpenAPI operation: ${operationId}`
        );

        return entry;
    }

    /**
     * Pure execution — no bindables
     * @param {string} operationId
     * @param {Record<string, unknown>} [parameters]
     * @param {AbortSignal | undefined} [signal]
     * @returns {Promise<unknown>}
     */
    async execute(operationId, parameters = {}, signal) {

        const entry = this.getOperation(operationId);

        if (this.validationOptions.validateRequests) {
            this.validateParameters(entry.spec, parameters);
        }

        const result = await this.executeHttp(entry, parameters, signal);

        if (this.validationOptions.validateResponses) {
            this.validateResponse(entry.spec, result);
        }

        return result;
    }

    /**
     * @param {OperationEntry} entry
     * @param {Record<string, unknown>} parameters
     * @param {AbortSignal | undefined} signal
     * @returns {Promise<unknown>}
     */
    async executeHttp(entry, parameters, signal) {

        const url = new URL(this.apiRootUrl + entry.pathKey);

        for (const [key, value] of Object.entries(parameters)) {
            url.searchParams.append(key, String(value));
        }

        /** @type {RequestInit} */
        const requestInit = {
            method: entry.methodName.toUpperCase()
        };

        if (signal && typeof signal === "object" && "aborted" in signal) {
            requestInit.signal = signal;
        }

        const response = await fetch(url.toString(), requestInit);

        Checkpoint.invariant(
            response.ok,
            `HTTP ${response.status}: ${response.statusText}`
        );

        return this.parseResponse(response);
    }

    /**
     * Parse response using registered payload parsers.
     * @param {Response} response
     * @returns {Promise<unknown>}
     */
    async parseResponse(response) {

        const contentType =
            response.headers.get("content-type") || "";

        const parser =
            this.payloadParsers.find(p =>
                p.supports(contentType)
            );

        Checkpoint.invariant(
            !!parser,
            `No payload parser registered for ${contentType}`
        );

        return parser?.parse(response);
    }

    /**
     * @param {OpenApiOperationSpec} specification
     * @param {Record<string, unknown>} parameters
     * @returns {void}
     */
    validateParameters(specification, parameters) {

        const requiredParams = (specification.parameters || [])
            .filter(/** @param {OpenApiParameterSpec} p */ (p) => p.required)
            .map(/** @param {OpenApiParameterSpec} p */ (p) => p.name);

        for (const name of requiredParams) {
            Checkpoint.invariant(
                name in parameters,
                `Missing required parameter: ${name}`
            );
        }
    }

    /**
     * @param {OpenApiOperationSpec} spec
     * @param {unknown} result
     * @returns {void}
     */
    validateResponse(spec, result) {

        if (!spec.responses) {
            return;
        }

        const hasSchema =
            Object.values(spec.responses)
                .some(
                    /** @param {OpenApiResponseSpec} r */
                    (r) => r && typeof r === "object" && "content" in r
                );

        if (!hasSchema && !this.validationOptions.allowNonCompliantResponses) {
            Checkpoint.invariant(
                false,
                "Response not declared in OpenAPI spec"
            );
        }
    }

    /**
     * @param {OpenApiDocument} apiDocument
     * @returns {Record<string, OperationEntry>}
     */
    buildOperationIdIndex(apiDocument) {

        /** @type {Record<string, OperationEntry>} */
        const index = {};

        for (const [pathKey, ops] of Object.entries(apiDocument.paths || {})) {
            const methodMap = /** @type {OpenApiMethodMap} */ (ops);

            for (const [methodName, spec] of Object.entries(methodMap)) {
                if (!spec || !spec.operationId) continue;

                index[spec.operationId] = {
                    pathKey,
                    methodName,
                    spec
                };
            }
        }

        return index;
    }
}
// wsui/src/api/OpenApiOperationProvider.js

import { Bindable } from "../core/Bindable.js";
import { OpenApiSpecification } from "./OpenApiSpecification.js";

/**
 * Per-operation execution surface with bindables.
 */
export class OpenApiOperationProvider {

    /** @type {OpenApiSpecification} */
    specification;

    /** @type {string} */
    operationId;

    /** @type {Bindable<any>} */
    result;

    /** @type {Bindable<any>} */
    error;

    /**
     *
     * @param{OpenApiSpecification} specification
     * @param {string} operationId
     */
    constructor(specification, operationId) {
        this.specification = specification;
        this.operationId = operationId;

        this.result = new Bindable(null);
        this.error = new Bindable(null);
    }

    /**
     * @param {Record<string, unknown>} parameters
     * @param {AbortSignal|undefined} signal
     */
    async execute(parameters = {}, signal) {

        this.error.set(null);

        try {
            const result =
                await this.specification.execute(
                    this.operationId,
                    parameters,
                    signal
                );

            this.result.set(result);
            return result;

        } catch (error) {
            this.error.set(error);
            throw error;
        }
    }

    /**
     *
     * @param {OpenApiSpecification} specification
     * @param {string} operationId
     * @return {OpenApiOperationProvider}
     */
    static createOpenApiProvider(specification, operationId) {
        return new OpenApiOperationProvider(specification, operationId);
    }
}

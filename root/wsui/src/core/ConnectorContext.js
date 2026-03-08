// wsui/src/core/ConnectorContext.js

import { Checkpoint } from "./Checkpoint.js";
import { BindContext } from "./BindContext.js";
import { InvocationContext } from "./InvocationContext.js";

export class ConnectorContext {

    /** @type {BindContext} */
    bindContext

    /** @type {InvocationContext} */
    invocationContext

    /**
     * @param {BindContext} bindContext
     * @param {InvocationContext} invocationContext
     */
    constructor(bindContext, invocationContext) {

        Checkpoint.invariant(
            bindContext instanceof BindContext,
            "ConnectorContext requires a BindContext"
        );

        Checkpoint.invariant(
            typeof invocationContext === "object",
            "ConnectorContext requires an invocationContext object"
        );

        this.bindContext = bindContext;
        this.invocationContext =
            invocationContext instanceof InvocationContext
                ? invocationContext
                : new InvocationContext(invocationContext);

        Object.freeze(this);
    }

    /**
     * @returns {*}
     */
    get value() {
        return this.invocationContext.value;
    }


    /**
     * @returns {*}
     */
    get key() {
        return this.bindContext.key;
    }

    /**
     *
     * @returns {*}
     */
    get event() {
        return this.invocationContext.event;
    }

    /**
     *
     * @returns {*}
     */
    get trigger() {
        return this.invocationContext.trigger;
    }


    /**
     *
     * @returns {string|undefined}
     */
    get elementPropertyPath() {
        return this.bindContext.elementPropertyPath;
    }
}
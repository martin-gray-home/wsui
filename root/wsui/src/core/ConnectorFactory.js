// wsui/src/core/ConnectorFactory.js

import { Checkpoint } from "./Checkpoint.js";
import { ConnectorForBindable } from "./ConnectorForBindable.js";
import { ConnectorForElement } from "./ConnectorForElement.js";
import { ConnectorForFunction } from "./ConnectorForFunction.js";
import { Bindable } from "./Bindable.js";
import { BindContext } from "./BindContext.js";

/**
 * @typedef {object} ResolutionContext
 * @property {string | undefined} elementPropertyPath
 */

/**
 * @typedef {object} ElementResolutionResult
 * @property {HTMLElement} element
 * @property {string[]} propertyPath
 */

export class ConnectorFactory {

    /** @type {HTMLElement} */
    rootElement;



    /**
     * @param {HTMLElement} rootElement
     */
    constructor(rootElement) {
        Checkpoint.invariant(
            rootElement instanceof HTMLElement,
            "ConnectorFactory requires a root HTMLElement"
        );

        this.rootElement = rootElement;
    }

    // ------------------------------------------------------------------
    // PUBLIC
    // ------------------------------------------------------------------

    /**
     * Create a connector for a reference within a fixed BindContext.
     *
     * @param {*} reference
     * @param {BindContext} bindContext
     * @returns {*}
     */
    create(reference, bindContext) {
        Checkpoint.invariant(
            bindContext instanceof BindContext,
            "ConnectorFactory.create requires a BindContext"
        );

        /** @type {ResolutionContext} */
        const resolutionContext = {
            elementPropertyPath: undefined
        };

        const resolved = this.resolve(reference, resolutionContext);

        let effectiveBindContext = bindContext;

        if (resolutionContext.elementPropertyPath) {
            effectiveBindContext = new BindContext({
                binder: bindContext.binder,
                bindSettings: bindContext.bindSettings,
                element: bindContext.element,
                container: bindContext.container,
                key: bindContext.key,
                value: bindContext.value,
                elementPropertyPath: resolutionContext.elementPropertyPath
            });
        }

        if (typeof resolved === "function") {
            return new ConnectorForFunction(resolved, effectiveBindContext);
        }

        if (resolved instanceof Bindable) {
            return new ConnectorForBindable(resolved, effectiveBindContext);
        }

        if (resolved instanceof HTMLElement) {
            return new ConnectorForElement(resolved, effectiveBindContext);
        }

        Checkpoint.expectation(
            false,
            `Skipping out of scope connector reference: ${String(reference)}`
        );
    }

    // ------------------------------------------------------------------
    // RESOLUTION
    // ------------------------------------------------------------------

    /**
     * @param {*} reference
     * @param {ResolutionContext} context
     * @returns {*}
     */
    resolve(reference, context) {
        if (typeof reference !== "string") {
            return reference;
        }

        const cleaned = reference.replaceAll(" ", "");

        const [pathPart, bindableName] = cleaned.split(":");

        const { element, propertyPath } =
            this.resolveElementAndPropertyPath(pathPart);

        if (bindableName !== undefined) {
            return this.resolveBindable(element, bindableName);
        }

        if (propertyPath.length > 0) {
            context.elementPropertyPath = propertyPath.join(".");
        }

        return element;
    }

    // ------------------------------------------------------------------
    // ELEMENT + PROPERTY PATH RESOLUTION
    // ------------------------------------------------------------------

    /**
     * Resolve element path first, remaining segments become property path.
     *
     * Examples:
     *   "newTodoInput" -> element=input, propertyPath=[]
     *   "toggleCompleted.checked" -> element=input, propertyPath=["checked"]
     *   "todoRow.toggleCompleted.checked" (row scoped) -> element=input, propertyPath=["checked"]
     *
     * @param {string} path
     * @returns {ElementResolutionResult}
     */
    resolveElementAndPropertyPath(path) {
        if (!path) {
            return {
                element: this.rootElement,
                propertyPath: []
            };
        }

        const usableSegments =  path.split(".")

        let element = this.rootElement;
        let index = 0;

        for (; index < usableSegments.length; index++) {
            const next =
                this.resolveChildElement(element, usableSegments[index]);

            if (!next) {
                break;
            }

            element = next;
        }

        Checkpoint.invariant(
            index > 0,
            `Unable to resolve element for reference '${path}'`
        );

        return {
            element,
            propertyPath: usableSegments.slice(index)
        };
    }

    // ------------------------------------------------------------------
    // ELEMENT LOOKUP
    // ------------------------------------------------------------------

    /**
     * @param {HTMLElement} scopeElement
     * @param {string} name
     * @returns {HTMLElement | null}
     */
    resolveChildElement(scopeElement, name) {
        if (scopeElement.matches?.(`[name="${name}"]`)) {
            return scopeElement;
        }

        const named =
            scopeElement.querySelector?.(`[name="${name}"]`);
        if (named instanceof HTMLElement) {
            return named;
        }

        if (scopeElement.matches(`[name="${name}"]`)) {
            return scopeElement;
        }


        const byTag =
            scopeElement.querySelector?.(name);
        if (byTag instanceof HTMLElement) {
            return byTag;
        }

        return null;
    }

    // ------------------------------------------------------------------
    // BINDABLE RESOLUTION (SUB-COMPONENT ONLY)
    // ------------------------------------------------------------------

    /**
     * @param {any} element
     * @param {string} name
     * @returns {Bindable<any>}
     */
    resolveBindable(element, name) {
        Checkpoint.invariant(
            Object.prototype.hasOwnProperty.call(element, name),
            `Bindable '${name}' not found on element`
        );

        const bindable = element[name];

        Checkpoint.invariant(
            bindable instanceof Bindable,
            `Property '${name}' is not a Bindable`
        );

        return bindable;
    }
}

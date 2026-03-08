// wsui/src/view/ViewRegistry.js

import { Checkpoint } from "../core/Checkpoint.js";

/**
 * @typedef {new (...constructorArguments: Array<any>) => HTMLElement} ViewConstructor
 */

/**
 * @typedef {Object} ViewRegistryEntry
 * @property {string} elementName
 * @property {ViewConstructor} ViewClass
 * @property {URL|null} moduleRoot
 */

export class ViewRegistry {

    /** @type {Map<string, ViewRegistryEntry>} */
    static registry = new Map();

    /**
     * @param {string} moduleId
     * @param {ViewConstructor} ViewClass
     * @param {string|URL|undefined} moduleLocation
     */
    static register(moduleId, ViewClass, moduleLocation) {

        try {
            Checkpoint.invariant(
                typeof moduleId === "string",
                "viewId must be a string"
            );

            Checkpoint.invariant(
                typeof ViewClass === "function",
                "ViewClass must be a class"
            );

            Checkpoint.invariant(
                ViewClass.prototype instanceof HTMLElement,
                "ViewClass must extend HTMLElement"
            );

            const elementName = this.toCustomElementName(moduleId, ViewClass.name);

            if (!customElements.get(elementName)) {
                customElements.define(elementName, ViewClass);
            }

            /** @type {URL|null} */
            let moduleRoot = null;

            if (moduleLocation) {
                if (moduleLocation instanceof URL) {
                    moduleRoot = moduleLocation;
                } else if (typeof moduleLocation === "string") {
                    moduleRoot = new URL("./", moduleLocation);
                }
            }

            this.registry.set(moduleId, {
                elementName,
                ViewClass,
                moduleRoot
            });
        }
        catch (error) {
            Checkpoint.absorb("Register error: ", error);
        }
    }

    /**
     * @param {string} moduleId
     * @param {string} viewClassName
     * @returns {string}
     */
    static toCustomElementName(moduleId, viewClassName) {
        Checkpoint.invariant(
            typeof moduleId === "string",
            "viewId must be a string"
        );

        const fullName = moduleId.includes(":") ?  moduleId : moduleId +(":" + viewClassName)

        return fullName
            .replace(/:/g, "-")
            .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
            .toLowerCase();
    }

    /**
     * @param {string} viewId
     * @returns {ViewRegistryEntry|null}
     */
    static get(viewId) {
        return this.registry.get(viewId) ?? null;
    }
}

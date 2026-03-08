// wsui/src/core/ConnectorForElement.js

import { Connector } from "./Connector.js";
import { Checkpoint } from "./Checkpoint.js";
import { BindContext } from "./BindContext.js";
import { ConnectorContext } from "./ConnectorContext.js";
import { Cast } from "./Cast.js";

export class ConnectorForElement extends Connector {

    /**
     *
     * @param {HTMLElement} element
     * @param {BindContext} bindContext
     */
    constructor(element, bindContext) {
        Checkpoint.invariant(
            element instanceof HTMLElement,
            "ConnectorForElement requires an HTMLElement"
        );

        Checkpoint.invariant(
            bindContext instanceof BindContext,
            "ConnectorForElement requires a BindContext"
        );

        super(bindContext);

        this.element = element;
    }

    /**
     * @param {ConnectorContext} connectorContext
     */
    write(connectorContext) {
        const propertyPath = connectorContext.elementPropertyPath;
        const value = connectorContext.value;

        if (propertyPath) {
            /** @type {any} */
            const elementAny = this.element;

            elementAny[propertyPath] = value;
            return;
        }

        if (this.element instanceof HTMLInputElement) {
            const inputElement =
                Cast.as(this.element, type => type instanceof HTMLInputElement);

            switch (inputElement.type) {
                case "checkbox":
                case "radio":
                    inputElement.checked = Boolean(value);
                    return;
            }

            inputElement.value = this.normalizedText(value);

            return;
        }

        if (this.element instanceof HTMLSelectElement) {
            const values = new Set(
                Array.isArray(value) ? value.map(String) : []
            );

            const selectElement =
                Cast.as(this.element, type => type instanceof HTMLSelectElement);

            for (const optionElement of Array.from(selectElement.options)) {
                optionElement.selected = values.has(optionElement.value);
            }
            return;
        }

        if (this.element instanceof HTMLAnchorElement) {
            const anchor = Cast.as(
                this.element,
                type => type instanceof HTMLAnchorElement
            );

            const normalized = this.normalizedText(value);

            anchor.href = normalized;
            anchor.textContent = normalized;

            return;
        }
        const normalized = this.normalizedText(value);

        if ("value" in this.element) {
            /** @type {any} */
            const elementAny = this.element;

            elementAny.value = normalized;
        } else {
            this.element.textContent = normalized;
        }
    }

    /**
     * @param {ConnectorContext} connectorContext
     * @returns {any}
     */
    read(connectorContext) {
        const propertyPath = connectorContext.elementPropertyPath;

        if (propertyPath) {
            /** @type {any} */
            const elementAny = this.element;

            return elementAny[propertyPath];
        }

        if (this.isCheckboxOrRadio()) {
            const inputElement =
                Cast.as(this.element, type => type instanceof HTMLInputElement);

            return inputElement.checked;
        }

        if (this.isMultiSelect()) {
            const selectElement =
                Cast.as(this.element, type => type instanceof HTMLSelectElement);

            return Array.from(selectElement.selectedOptions)
                .map(option => option.value);
        }

        if ("value" in this.element) {
            /** @type {any} */
            const elementAny = this.element;

            return elementAny.value;
        }

        return this.element.textContent;
    }

    /**
     *
     * @param {function} callback
     * @returns {function}
     */
    subscribe(callback) {
        const eventName = this.bindContext.bindSettings?.event;
        if (!eventName) return () => {};

        const listener = (/** @type {any} */ event) => {
            callback(event);
        };

        this.element.addEventListener(eventName, listener);

        return () =>
            this.element.removeEventListener(eventName, listener);
    }

    isCheckboxOrRadio() {
        return this.element instanceof HTMLInputElement &&
            (this.element.type === "checkbox" ||
                this.element.type === "radio");
    }

    isMultiSelect() {
        return this.element instanceof HTMLSelectElement &&
            this.element.multiple === true;
    }

    /**
     *
     * @param {any} value
     * @returns {string}
     */
    normalizedText(value) {
        return value === undefined || value === null
            ? ""
            : String(value);
    }
}

import { Checkpoint } from "./Checkpoint.js";
import { BindSettings } from "./BindSettings.js";


export class BindContext {

    /** @type {BindSettings} */
    bindSettings

    /** @type {HTMLElement | undefined}  */
    element

    /** @type {HTMLElement | undefined} */
    container

    /** @type {any|undefined} */
    binder

    /** @type {any} */
    key;

    /** @type {any} */
    value;

    /** @type {string | undefined} */
    elementPropertyPath = undefined;

    /**
     * @typedef {object} BindContextOptions
     * @property {BindSettings} bindSettings
     * @property {HTMLElement} [element]
     * @property {HTMLElement} [container]
     * @property {any} [binder]
     * @property {object} [key]
     * @property {object} [value]
     * @property {string} [elementPropertyPath]
     *
     * @param {BindContextOptions} options
     */
    constructor(options) {
        Checkpoint.invariant(
            typeof options === "object",
            "BindContext must be constructed with an object"
        );

        this.binder = options.binder

        // Required identity
        Checkpoint.invariant(
            !!this.binder,
            "BindContext requires a binder"
        );

        this.bindSettings = options.bindSettings;

        Checkpoint.invariant(
            this.bindSettings instanceof BindSettings,
            "BindContext requires bindSettings to be a BindSettings"
        );

        this.element = options.element

        Checkpoint.invariant(
            this.element instanceof HTMLElement,
            "BindContext requires a DOM element"
        );

        this.container = options.container

        Checkpoint.invariant(
            this.container instanceof HTMLElement,
            "BindContext requires a DOM container"
        );

        this.key = options.key;
        this.value = options.value;
        this.elementPropertyPath = options.elementPropertyPath;

        Object.freeze(this);
    }

    isCollectionScoped() {
        return this.key !== undefined;
    }
}

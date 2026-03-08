import { Bindable } from "./Bindable.js";
import { Checkpoint } from "./Checkpoint.js";

export class BindSettings {

    /** @type {object|undefined} */
    from = undefined;

    /** @type {object|undefined} */
    into = undefined;

    /** @type {object|[]} */
    mappings = [];

    /** @type {object|undefined} */
    mapping = undefined;

    /** @type {Bindable<any>|undefined} */
    trigger = undefined;

    /** @type {string|undefined} */
    event = undefined;

    /**
     * @typedef {object} BindSettingsOptions
     * @property {any} from
     * @property {any} into
     * @property {object[]} [mappings]
     * @property {object} [mapping]
     * @property {Bindable<any>} [trigger]
     * @property {string} [event]
     * @param {BindSettingsOptions} options
     */
    constructor(options ) {
        Checkpoint.invariant(
            typeof options === "object",
            "BindSettings must be constructed with an object"
        );

        Object.assign(this, options);

        Checkpoint.invariant(
            !!this.from,
            "BindSettings must contain a from value"
        );

        Checkpoint.invariant(
            !!(this.into || this.mappings),
            "BindSettings must contain an into or mappings value"
        );

        Checkpoint.invariant(
            !this.event || typeof this.event === "string",
            "BindSettings.event must be a string if provided"
        );

        Object.freeze(this);
    }
}

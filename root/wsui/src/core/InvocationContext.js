export class InvocationContext {

    /** @type {any | undefined} */
    value

    /** @type {any | undefined} */
    trigger

    /** @type {Event | undefined} */
    event

    /** @type {any | undefined} */
    source

    /** @type {any | undefined} */
    connection

    /**
     * @typedef InvocationContextOptions
     * @property {any} [value]
     * @property {any} [trigger]
     * @property {any} [event]
     * @property {any} [source]
     * @property {any} [connection]
     * @param {InvocationContextOptions} options
     */
    constructor(options = {}) {
        this.value = options.value;
        this.trigger = options.trigger;
        this.event = options.event;
        this.source = options.source;
        this.connection = options.connection;

        Object.freeze(this);
    }
}

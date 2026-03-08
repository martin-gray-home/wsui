// wsui/src/core/Bindable.js

import { Checkpoint } from "./Checkpoint.js";
import { BindableNotification } from "./BindableNotification.js";

/**
 * A Bindable is an observable wrapper around a value.
 *
 * - Always returns a Proxy instance (for Map/Array method interception).
 * - Subscribers receive BindableNotification objects (NOT raw values).
 *
 * @template T
 */
export class Bindable {

    /** @type {T} */
    value

    /** @type {Set<(notification: BindableNotification) => void>} */
    subscribers

    /**
     * @param {T} value
     */
    constructor(value) {

        this.value = value;

        this.subscribers = new Set();

        // Bindable is ALWAYS a proxy.
        // Cast is required for TypeScript because constructor returns Proxy.
        // @type {any}
        return this.createProxy();
    }

    // ------------------------------------------------------------------
    // PUBLIC API
    // ------------------------------------------------------------------

    /**
     * @returns {T}
     */
    get() {
        return this.value;
    }

    /**
     * Canonical scalar setter.
     *
     * NOTE:
     * - For Map bindables, Map.set takes precedence via Proxy interception.
     *
     * @param {T} value
     */
    set(value) {
        this.update(value);
    }

    /**
     * Replace value (SCALARS ONLY).
     *
     * @param {T} value
     */
    update(value) {
        Checkpoint.invariant(
            !(this.value instanceof Map) &&
            !Array.isArray(this.value),
            "update() is not allowed on collection Bindables"
        );

        this.value = value;

        this.notify(
            new BindableNotification("update", { value })
        );
    }

    /**
     * @param {(notification: BindableNotification) => void} listener
     * @returns {() => boolean}
     */
    subscribe(listener) {
        Checkpoint.invariant(
            typeof listener === "function",
            "Bindable.subscribe requires a function"
        );

        this.subscribers.add(listener);

        return () => this.subscribers.delete(listener);
    }

    /**
     * @param {BindableNotification} notification
     */
    notify(notification) {
        for (const listener of this.subscribers) {
            try {
                listener(notification);
            } catch (error) {
                Checkpoint.absorb(
                    "Error invoking Bindable subscriber",
                    error,
                );
            }
        }
    }

    // ------------------------------------------------------------------
    // PROXY
    // ------------------------------------------------------------------

    /**
     * Create the Proxy wrapper.
     *
     * TypeScript requires casting because Proxy breaks normal constructor typing.
     *
     * @returns {any}
     */
    createProxy() {

        /** @type {Bindable<T>} */
        const target = this;

        return new Proxy(target, {
            /**
             * @param {Bindable<T>} _
             * @param {string | symbol} property
             * @returns {any}
             */
            get(_, property) {

                const wrappedValue = target.value;

                // --------------------------------------------------
                // 1. Wrapped value takes precedence (Map / Array)
                // --------------------------------------------------

                if (
                    wrappedValue !== null &&
                    (typeof wrappedValue === "object" ||
                        typeof wrappedValue === "function")
                ) {
                    const record =
                        /** @type {Record<string | symbol, any>} */ (wrappedValue);

                    if (property in record) {

                        const inner = record[property];

                        if (typeof inner === "function") {

                            /**
                             * @param {...any} args
                             */
                            return (...args) => {
                                const result = inner.apply(wrappedValue, args);
                                target.handleInvocation(String(property), args, result);
                                return result;
                            };
                        }

                        return inner;
                    }
                }

                // --------------------------------------------------
                // 2. Bindable API fallback
                // --------------------------------------------------

                const selfRecord =
                    /** @type {Record<string | symbol, any>} */ (target);

                if (property in selfRecord) {

                    const own = selfRecord[property];

                    return typeof own === "function"
                        ? own.bind(target)
                        : own;
                }

                return undefined;
            }
        });
    }

    // ------------------------------------------------------------------
    // INVOCATION HANDLING
    // ------------------------------------------------------------------

    /**
     * @param {string} method
     * @param {any[]} args
     * @param {any} result
     */
    handleInvocation(method, args, result) {

        // --------------------------------------------------------------
        // Map semantics
        // --------------------------------------------------------------

        if (this.value instanceof Map) {

            switch (method) {

                case "set":
                    Checkpoint.invariant(
                        args.length === 2,
                        "Map.set requires (key, value)"
                    );

                    this.notify(
                        new BindableNotification("map:set", {
                            key: args[0],
                            value: args[1]
                        })
                    );
                    return;

                case "delete":
                    Checkpoint.invariant(
                        args.length === 1,
                        "Map.delete requires (key)"
                    );

                    this.notify(
                        new BindableNotification("map:delete", {
                            key: args[0]
                        })
                    );
                    return;

                case "clear":
                    this.notify(
                        new BindableNotification("map:clear")
                    );
                    return;
            }

            return;
        }

        // --------------------------------------------------------------
        // Array semantics
        // --------------------------------------------------------------

        if (Array.isArray(this.value)) {

            switch (method) {

                case "push":
                    this.notify(
                        new BindableNotification("array:push", {
                            values: args
                        })
                    );
                    return;

                case "pop":
                    this.notify(
                        new BindableNotification("array:pop")
                    );
                    return;

                case "splice":
                    this.notify(
                        new BindableNotification("array:splice", {
                            args
                        })
                    );
                    return;
            }

            return;
        }

        // --------------------------------------------------------------
        // Primitive semantics
        // --------------------------------------------------------------

        if (this.isPrimitive(this.value)) {

            if (result !== this.value) {

                this.value = result;

                this.notify(
                    new BindableNotification("replace", {
                        value: result
                    })
                );
            }
        }
    }

    // ------------------------------------------------------------------
    // UTIL
    // ------------------------------------------------------------------

    /**
     * @param {any} value
     * @returns {boolean}
     */
    isPrimitive(value) {
        return (
            typeof value === "string" ||
            typeof value === "number" ||
            typeof value === "boolean"
        );
    }
}

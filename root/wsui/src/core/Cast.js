// @ts-nocheck
// wsui/src/core/Cast.js

import { Checkpoint } from "./Checkpoint.js";

export class Cast {

    /**
     * Type assertion helper with optional runtime validation.
     * Useful for typescript and can maintain runtime safety my asserting the cast is valid
     *
     * Usage:
     *
     *   /** @type {HTMLInputElement} *\/
     *   const input = Cast.as(element, type => type instanceof HTMLInputElement);
     *
     * Or without validation:
     *
     *   const writable = Cast.as(element);
     *
     * @template T
     * @param {*} value
     * @param {(value: any) => boolean} [predicate]
     * @param {string} [message]
     * @returns {T}
     */
    static as(value, predicate, message) {

        if (predicate) {
            Checkpoint.invariant(
                predicate(value),
                message ?? "Cast.as assertion failed"
            );
        }

        return /** @type {T} */ (value);
    }
}

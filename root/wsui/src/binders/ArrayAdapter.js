// @ts-ignore
import { Bindable } from "../core/Bindable.js";
import { Checkpoint } from "../core/Checkpoint.js";

export class ArrayAdapter {

    /** @type {Array<any>} */
    previous

    constructor() {
        this.previous = [];
    }

    /**
     * @param {{ value: Array<any> }} bindable
     */
    validate(bindable) {
        Checkpoint.invariant(
            Array.isArray(bindable.value),
            "ArrayAdapter requires Bindable<Array>"
        );
    }

    /**
     * @param {{ value: Array<any> }} bindable
     * @param {(index: number, value: any) => void} callback
     */
    iterate(bindable, callback) {
        bindable.value.forEach((value, index) => {
            callback(index, value);
        });

        this.previous = bindable.value.slice();
    }

    /**
     * @param {{ value: Array<any> }} bindable
     * @param {any} key
     * @returns {boolean}
     */
    has(bindable, key) {
        return (
            typeof key === "number" &&
            key >= 0 &&
            key < bindable.value.length
        );
    }

    /**
     * @param {Bindable<Array<*>>} bindable
     * @param {function} handler
     * @returns {any}
     */
    subscribe(bindable, handler) {
        return bindable.subscribe(() => {

            const current = bindable.value;
            const previous = this.previous;

            let changed = false;

            if (current.length !== previous.length) {
                changed = true;
            } else {
                for (let i = 0; i < current.length; i++) {
                    if (current[i] !== previous[i]) {
                        changed = true;
                        break;
                    }
                }
            }

            if (changed) {

                handler({ type: "clear" });

                current.forEach((value, index) => {
                    handler({
                        type: "set",
                        key: index,
                        value
                    });
                });

                this.previous = current.slice();
            } else {
                this.previous = current.slice();
            }
        });
    }
}

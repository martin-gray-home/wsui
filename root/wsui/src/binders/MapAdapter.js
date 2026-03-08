// @ts-ignore

import { Checkpoint } from "../core/Checkpoint.js";

export class MapAdapter {

    /**
     * @param {any} bindable
     */
    validate(bindable) {
        Checkpoint.invariant(
            bindable.value instanceof Map,
            "MapAdapter requires Bindable<Map>"
        );
    }

    /**
     * @param {Map<any,any>} bindable
     * @param {Function} callback
     */
    iterate(bindable, callback) {
        for (const [key, value] of bindable.entries()) {
            callback(key, value);
        }
    }

    /**
     *
     * @param {Map<any,any>} bindable
     * @param {string} key
     * @returns {*}
     */
    has(bindable, key) {
        return bindable.has(key);
    }

    /**
     * @param {any} bindable
     * @param {Function} handler
     * @returns {*}
     */
    subscribe(bindable, handler) {
        return bindable.subscribe((/** @type {{ type: any; key: any; value: any; }} */ notification) => {
            switch (notification.type) {
                case "map:set":
                    handler({
                        type: "set",
                        key: notification.key,
                        value: notification.value
                    });
                    return;

                case "map:delete":
                    handler({
                        type: "delete",
                        key: notification.key
                    });
                    return;

                case "map:clear":
                    handler({type: "clear"});
                    return;
            }
        });
    }
}
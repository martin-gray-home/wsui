// wsui/src/core/BindableNotification.js

export class BindableNotification {

    /** @type {any} */
    key

    /** @type {any} */
    value

    /**
     * @param {any} type
     * @param {object} payload
     */
    constructor(type, payload = {}) {
        this.type = type;
        Object.assign(this, payload);
    }

}
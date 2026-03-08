// wsui/core/Singleton.js

export class Singleton {
    /** @type {any} */
    static instance = null;

    constructor() {
        /**
         *
         * @type {Singleton}
         */
        if (Singleton.instance) {
            return Singleton.instance;
        }

        Singleton.instance = this;
    }

    static singleton() {
        if (!this.instance) {
            this.instance = new this();
        }
        return this.instance;
    }

    /**
     * @param {any} instance
     */
    static setSingleton(instance) {
        this.instance = instance;
    }

    static clearInstance() {
        this.instance = null;
    }
}

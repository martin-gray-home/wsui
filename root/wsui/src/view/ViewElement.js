// wsui/src/view/ViewElement.js

import { Checkpoint } from "../core/Checkpoint.js";
import { ViewCleanup } from "./ViewCleanup.js";


/**
 * @typedef {new (...constructorArguments: Array<any>) => any} BinderConstructor
 */
/**
 * @typedef {Object} BinderOptions
 * @property {BinderConstructor} BinderClass
 * @property {string} binderType
 * @property {Object} bindSettings
 */

/**
 * @typedef {Object} ApplyDeclarationsScopedOptions
 * @property {HTMLElement} rootElement
 * @property {HTMLElement} viewElement
 * @property {any} bindContext
 * @property {ViewCleanup} viewCleanup
 * @property {any} [connectorFactory]
 */

/**
 * ViewElement
 *
 * Base class for all WSUI custom elements.
 */
export class ViewElement extends HTMLElement {

    /** @type {BinderOptions[]} */
    binderDeclarationList

    /** @type {ViewCleanup} */
    viewCleanup

    /** @type {boolean} */
    isBound

    constructor() {
        super();

        this.binderDeclarationList = [];

        this.viewCleanup = new ViewCleanup({
            viewName: this.constructor?.name ?? "UnknownView",
            binderName: "ViewElement"
        });

        this.isBound = false;
    }

    /**
     * @returns {string}
     */
    information() {
        return `${this.constructor.name} current binders: ${JSON.stringify(this.binderDeclarationList)}`;
    }

    /** @returns {string} */
    template() {
        return `
        <article class="card">
            <h2>Binder Test</h2>

            <div class="grid">
                <div class="field">
                    <label>Title</label>
                    <input name="titleInput" type="text">
                </div>

                <div class="field">
                    <label>Number</label>
                    <input name="numberInput" type="number">
                </div>
            </div>

            <div class="divider"></div>

            <section>
                <h3>Output</h3>

                <div class="grid">
                    <div>
                        <small>Title</small>
                        <div class="bold" name="titleOutput"></div>
                    </div>

                    <div>
                        <small>Double</small>
                        <div class="bold" name="numberOutput"></div>
                    </div>
                </div>
            </section>

            <div class="divider padding"></div>

            <section class="card ">
                <h3>User (ObjectBinder)</h3>

                <div name="userSection" class="grid">
                    <div>
                        <small>Name</small>
                        <div class="bold" name="userName"></div>
                    </div>

                    <div>
                        <small>Email</small>
                        <div class="bold" name="userEmail"></div>
                    </div>
                </div>
            </section>

            <div class="divider"></div>

            <section>
                <h3>Users (MapBinder)</h3>

                <!-- template row -->
                <article class="card" name="userRow">
                    <div class="grid">
                        <div>
                            <small>Name</small>
                            <div class="bold" name="userName"></div>
                        </div>

                        <div>
                            <small>Email</small>
                            <div class="bold" name="userEmail"></div>
                        </div>
                    </div>
                </article>
            </section>
        </article>
    `;
    }

    async onInit() {}
    onBind() {}
    onUnbind() {}

    async connectedCallback() {
        if (this.isBound) {
            return;
        }

        try {
            Checkpoint.lifecycle(`Connecting started view:${this.information()}`);

            this.loadTemplateIntoDomView();
            this.onBind();

            Checkpoint.lifecycle(`Connecting initializing view:${this.information()}`);
            await this.tryInit()

            Checkpoint.lifecycle(`Connecting binding view:${this.information()}`);
            this.applyViewBindings({});
            this.isBound = true;

            Checkpoint.lifecycle(`Connecting success view:${this.information()}`);
        }
        catch (error) {
            Checkpoint.absorb(`Connecting error view:${this.information()}`, error);
        }
    }

    disconnectedCallback() {
        if (!this.isBound) {
            return;
        }

        try {
            Checkpoint.lifecycle(`Disconnecting view:${this.information()}`);

            this.viewCleanup.run("disconnect");
            this.onUnbind();
            this.isBound = false;
        }
        catch (error) {
            Checkpoint.absorb("Disconnection error:", error);
        }
    }

    async tryInit() {
        try {
            await this.onInit?.()
        }
        catch (error) {
            Checkpoint.absorb("InitError:", error);
        }
    }

    loadTemplateIntoDomView() {
        const html = this.template();

        Checkpoint.invariant(
            typeof html === "string",
            "ViewElement.template() must return a string"
        );

        this.innerHTML = html;
    }

    /**
     * @param {BinderConstructor} BinderClass
     * @returns {{ bind: (bindSettings?: Object) => ViewElement }}
     */
    use(BinderClass) {
        Checkpoint.invariant(
            typeof BinderClass === "function",
            "ViewElement.use requires a Binder class"
        );

        return {
            /**
             * @param {Object} [bindSettings]
             * @returns {ViewElement}
             */
            bind: (bindSettings = {}) => {
                /** @type {BinderOptions} */
                const binderDeclaration = {
                    BinderClass,
                    binderType: BinderClass.name,
                    bindSettings: bindSettings
                };

                this.binderDeclarationList.push(binderDeclaration);

                Checkpoint.lifecycle(
                    `Binder declaration: ${JSON.stringify(binderDeclaration)}`
                );

                return this;
            }
        };
    }

    /**
     * @param {any} bindContext
     */
    applyViewBindings(bindContext) {
        this.applyDeclarationsScoped({
            rootElement: this,
            viewElement: this,
            bindContext: bindContext,
            viewCleanup: this.viewCleanup
        });
    }

    /**
     * Apply all declared binders within a scoped DOM root.
     *
     * IMPORTANT:
     * - Supports scoped ConnectorFactory injection
     * - Enables correct event binding on cloned row elements
     *
     * @param {ApplyDeclarationsScopedOptions} settings
     */
    applyDeclarationsScoped({
                                rootElement,
                                viewElement,
                                bindContext,
                                viewCleanup,
                                connectorFactory
                            }) {
        Checkpoint.invariant(
            rootElement instanceof HTMLElement,
            "applyDeclarationsScoped requires rootElement to be an HTMLElement"
        );

        Checkpoint.invariant(
            viewElement instanceof HTMLElement,
            "applyDeclarationsScoped requires viewElement to be an HTMLElement"
        );

        Checkpoint.invariant(
            viewCleanup instanceof ViewCleanup,
            "applyDeclarationsScoped requires a ViewCleanup instance"
        );

        for (const binderDeclaration of this.binderDeclarationList) {
            /** @type BinderConstructor*/
            const BinderClass = binderDeclaration.BinderClass;
            const bindSettings = binderDeclaration.bindSettings;

            /** @type {any} */
            const binder = new BinderClass(rootElement, viewElement);

            if (connectorFactory) {
                binder.connectorFactory = connectorFactory;
            }

            if (!binder.canHandleBinding(bindSettings)) {
                continue;
            }

            binder.bind(bindSettings, bindContext);

            viewCleanup.register(() => binder.unbind?.());
        }
    }
}

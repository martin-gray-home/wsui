// wsui/src/view/ViewBinder.js

import { Checkpoint } from "../core/Checkpoint.js";
import { ViewCleanup } from "./ViewCleanup.js";
import { ConnectorFactory } from "../core/ConnectorFactory.js";
import { BindContext } from "../core/BindContext.js";
import { BindSettings } from "../core/BindSettings.js";
import { Bindable } from "../core/Bindable.js";

export class ViewBinder {
    /** @type {HTMLElement } */
    rootElement

    /** @type {HTMLElement } */
    viewElement

    /** @type {BindSettings} */
    bindSettings

    /** @type {BindContext} */
    bindContext

    /** @type {boolean} */
    isBound = false

    /**
     * @param {HTMLElement} rootElement
     * @param {HTMLElement} viewElement
     */
    constructor(rootElement, viewElement) {
        Checkpoint.invariant(
            rootElement instanceof HTMLElement,
            "ViewBinder requires rootElement to be an HTMLElement"
        );

        Checkpoint.invariant(
            viewElement instanceof HTMLElement,
            "ViewBinder requires viewElement to be an HTMLElement"
        );

        this.rootElement = rootElement;
        this.viewElement = viewElement;
        this.bindSettings = new BindSettings({ from: this, into: this });

        this.bindContext = new BindContext({
            binder: this,
            bindSettings: this.bindSettings,
            element: this.rootElement,
            container: this.rootElement,
            elementPropertyPath: undefined,
            key: undefined,
            value: undefined
        });

        this.cleanup = new ViewCleanup({
            viewName: this.viewElement.constructor?.name ?? "UnknownView",
            binderName: this.constructor.name
        });

        this.connectorFactory =
            new ConnectorFactory(this.rootElement);
    }

    information() {
        return `${this.constructor.name} settings=${JSON.stringify(this.bindSettings)} context=${JSON.stringify({
            key: this.bindContext?.key,
            value: this.bindContext?.value
        })}`;
    }

    /**
     * Eligibility hook.
     * @param {BindSettings} bindSettings
     * @returns {boolean}
     */
    canHandleBinding(bindSettings) {
        if (!bindSettings || typeof bindSettings !== "object") {
            return false;
        }

        const { from, into, mappings } = bindSettings;

        if (into instanceof HTMLElement) {
            return this.rootElement === into || this.rootElement.contains(into);
        }

        if (typeof into === "string") {
            return this.rootElement.querySelector(`[name="${into}"]`) instanceof HTMLElement;
        }

        if (from instanceof HTMLElement) {
            return this.rootElement === from || this.rootElement.contains(from);
        }

        if (typeof from === "string") {
            return this.rootElement.matches(`[name="${from}"]`) ||
                this.rootElement.querySelector(`[name="${from}"]`) instanceof HTMLElement;
        }

        if (from instanceof Bindable) {
            return true
        }

        if (into instanceof Bindable) {
            return true
        }

        return mappings !== undefined;
    }

    // ------------------------------------------------------------------
    // BIND LIFECYCLE
    // ------------------------------------------------------------------

    /**
     * @param {BindSettings} bindSettings
     * @param {BindContext|undefined} bindContext
     * @returns {this}
     */
    bind(bindSettings, bindContext) {
        if (this.isBound) {
            return this;
        }

        Checkpoint.invariant(
            bindSettings !== null && typeof bindSettings === "object",
            "bindSettings must be an object"
        );

        try {
            this.bindSettings =
                bindSettings instanceof BindSettings
                    ? bindSettings
                    : new BindSettings(bindSettings);

            if (this.bindSettings?.trigger) {
                this.registerDisposable(
                    this.bindSettings.trigger.subscribe(() => {
                        this.onTrigger?.();
                    }),
                    "bindSettings.trigger"
                );
            }

            this.bindContext = new BindContext({
                binder: this,
                bindSettings: this.bindSettings,
                container: this.rootElement,
                element: this.rootElement,
                elementPropertyPath: undefined,
                key: bindContext?.key,
                value: bindContext?.value
            });

            Checkpoint.lifecycle(`Binding: ${this.information()}`);
            this.onBind();
            this.isBound = true;
            Checkpoint.lifecycle(`Binding completed: ${this.information()}`);

        } catch (error) {
            Checkpoint.absorb(
                `Binding error: ${this.information()}`,
                error
            );
        }

        return this;
    }

    unbind() {
        if (!this.isBound) {
            return this;
        }

        try {
            Checkpoint.lifecycle(`Unbinding: ${this.information()}`);
            this.cleanup.run("unbind");
            this.onUnbind();
            this.isBound = false;
            Checkpoint.lifecycle(`Unbinding completed: ${this.information()}`);
        } catch (error) {
            Checkpoint.absorb(
                `Unbinding error: ${this.information()}`,
                error
            );
        }

        return this;
    }

    /**
     * @param {function} disposable
     * @param {string} diagnostic
     */
    registerDisposable(disposable, diagnostic) {
        this.cleanup.register(disposable, diagnostic);
    }

    onBind() {}
    onTrigger() {}
    onUnbind() {}
}

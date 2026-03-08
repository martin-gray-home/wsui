import { ViewBinder } from "../view/ViewBinder.js";
import { Checkpoint } from "../core/Checkpoint.js";

/**
 * I18nBinder
 *
 * Minimal, deterministic binder.
 *
 * Rules:
 *  - Provider is pure state
 *  - Binder owns DOM effects
 *  - Pull current state once on bind
 *  - React to future changes
 */
export class I18nBinder extends ViewBinder {

    constructor(domView) {
        super(domView);

        this.translationTargets = new Map();
        this.dataValue = null;
    }

    //------------------------------------------------------------------
    // BIND
    //------------------------------------------------------------------

    onBind() {
        Checkpoint.invariant(
            this.bindSettings.from?.dataValue,
            "I18nBinder requires a provider with a dataValue"
        );

        this.dataValue = this.bindSettings.from.dataValue;

        const root = this.domView.htmlElement;
        const elements = root.querySelectorAll("[i18n], [name]");

        for (const element of elements) {
            const key = this.resolveTranslationKey(element);
            if (!key) continue;

            this.translationTargets.set(key, element);
            element.setAttribute("i18n", key);
        }

        // 1) Listen for future changes
        this.dataValue.subscribe(() => {
            this.applyTranslations();
        });

        this.applyTranslations();
    }

    //------------------------------------------------------------------
    // APPLY
    //------------------------------------------------------------------

    applyTranslations() {
        if (!this.dataValue) return;

        this.dataValue.visit((value, key) => {
            if (typeof key !== "string") return;
            if (value === undefined || value === null) return;

            const element = this.translationTargets.get(key);
            if (!element) return;

            if (element.textContent !== value) {
                element.textContent = value;
            }
        });
    }

    //------------------------------------------------------------------
    // KEY RESOLUTION
    //------------------------------------------------------------------

    resolveTranslationKey(element) {
        const explicit = element.getAttribute("i18n");
        if (explicit) return explicit;

        const elementName = element.getAttribute("name");
        if (!elementName) return null;

        const context = this.resolveContext(element);
        if (!context) return null;

        const viewId = this.domView?.viewId;
        if (!viewId) return null;

        return `${viewId}.${context}.${elementName}.text`;
    }

    resolveContext(element) {
        let pointer = element.parentElement;

        while (pointer) {
            const name = pointer.getAttribute("name");
            if (name) return name;

            const aria = pointer.getAttribute("aria-label");
            if (aria) return aria;

            const role = pointer.getAttribute("role");
            if (role) return role;

            pointer = pointer.parentElement;
        }

        return null;
    }
}

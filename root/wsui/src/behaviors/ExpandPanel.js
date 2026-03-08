// wsui/behaviors/ExpandPanel.js
// (Full file replacement)

import { ViewBinder } from "../view/ViewBinder.js";

export class ExpandPanel extends ViewBinder {

    constructor(view) {
        super(view);

        this.duration = 250;
        this.easing = "ease";

        this.scopeName = null;
        this.targetName = null;

        this.scopeElement = null;
        this.targetElement = null;

        this.active = false;

        this.scopeHeight = 0;
        this.targetHeight = 0;

        this.originalScopeHeight = "";
        this.originalScopeOverflow = "";

        this.siblingElements = [];
        this.siblingDisplayStyles = [];
    }

    withinArea(name) {
        this.scopeName = name;
        return this;
    }

    expandPanel(name) {
        this.targetName = name;
        return this;
    }

    // ---------------------------------------------------------------------
    // BIND
    // ---------------------------------------------------------------------

    onBind() {
        const root = this.view.root;

        this.scopeElement = root.querySelector(`[name="${this.scopeName}"]`);
        this.targetElement = root.querySelector(`[name="${this.targetName}"]`);

        if (!this.scopeElement || !this.targetElement) {
            throw new Error("ExpandPanel: scope or target element not found.");
        }
    }

    // ---------------------------------------------------------------------
    // PUBLIC ACTIONS
    // ---------------------------------------------------------------------

    maximize() {
        this._activate();
    }

    restore() {
        this._deactivate();
    }

    toggle() {
        this.active ? this._deactivate() : this._activate();
    }

    // ---------------------------------------------------------------------
    // ACTIVATE (MAXIMIZE)
    // ---------------------------------------------------------------------

    _activate() {
        if (this.active) return;

        const scope = this.scopeElement;
        const target = this.targetElement;

        // Measure
        this.scopeHeight = scope.getBoundingClientRect().height;
        this.targetHeight = target.getBoundingClientRect().height;

        // Preserve original styles
        this.originalScopeHeight = scope.style.height;
        this.originalScopeOverflow = scope.style.overflow;

        // Lock scope
        scope.style.height = `${this.scopeHeight}px`;
        scope.style.overflow = "hidden";

        // Hide siblings
        this.siblingElements = [];
        this.siblingDisplayStyles = [];

        for (const child of scope.children) {
            if (child === target) continue;
            this.siblingElements.push(child);
            this.siblingDisplayStyles.push(child.style.display || "");
            child.style.display = "none";
        }

        // Prepare animation
        target.style.transition = `height ${this.duration}ms ${this.easing}`;
        target.style.height = `${this.targetHeight}px`;

        requestAnimationFrame(() => {
            target.style.height = `${this.scopeHeight}px`;
        });

        this.active = true;
    }

    // ---------------------------------------------------------------------
    // DEACTIVATE (RESTORE)
    // ---------------------------------------------------------------------

    _deactivate() {
        if (!this.active) return;

        const scope = this.scopeElement;
        const target = this.targetElement;

        // Start from expanded height
        target.style.transition = `height ${this.duration}ms ${this.easing}`;
        target.style.height = `${this.scopeHeight}px`;

        requestAnimationFrame(() => {
            target.style.height = `${this.targetHeight}px`;
        });

        const onEnd = () => {
            // Restore siblings
            this.siblingElements.forEach((el, i) => {
                const original = this.siblingDisplayStyles[i];
                if (original) el.style.display = original;
                else el.style.removeProperty("display");
            });

            // Restore scope styles
            if (this.originalScopeHeight)
                scope.style.height = this.originalScopeHeight;
            else
                scope.style.removeProperty("height");

            if (this.originalScopeOverflow)
                scope.style.overflow = this.originalScopeOverflow;
            else
                scope.style.removeProperty("overflow");

            // Clean target
            target.style.removeProperty("height");
            target.style.removeProperty("transition");

            this.active = false;
        };

        target.addEventListener("transitionend", onEnd);

        // 🔑 Register listener as disposable
        this.registerDisposable(
            {
                dispose: () => {
                    target.removeEventListener("transitionend", onEnd);
                }
            },
            {
                type: "DOM.event",
                event: "transitionend",
                purpose: "ExpandPanel restore animation"
            }
        );
    }

    // ---------------------------------------------------------------------
    // UNBIND
    // ---------------------------------------------------------------------

    onUnbind() {
        this.scopeElement = null;
        this.targetElement = null;
        this.active = false;
        this.siblingElements = [];
        this.siblingDisplayStyles = [];
    }
}

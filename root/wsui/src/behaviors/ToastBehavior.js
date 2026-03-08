// wsui/src/behaviors/ToastBehavior.js
// (Full file replacement)

import { ViewBinder } from "../view/ViewBinder.js";

export class ToastBehavior extends ViewBinder {
    static injectedStyleBlocks = new Set();

    static {
        this.injectStyles(`
            .wsui-drawer-container {
                position: relative;
                overflow: hidden;
            }

            .wsui-drawer {
                position: absolute;
                transition: transform 0.3s ease;
            }

            .wsui-drawer-closed {
                visibility: hidden;
                pointer-events: none;
            }

            .wsui-drawer-open {
                visibility: visible;
                pointer-events: auto;
            }

            .wsui-drawer-left {
                top: 0;
                bottom: 0;
                left: 0;
                transform: translateX(-100%);
            }

            .wsui-drawer-right {
                top: 0;
                bottom: 0;
                right: 0;
                transform: translateX(100%);
            }

            .wsui-drawer-top {
                left: 0;
                right: 0;
                top: 0;
                transform: translateY(-100%);
            }

            .wsui-drawer-bottom {
                left: 0;
                right: 0;
                bottom: 0;
                transform: translateY(100%);
            }
        `);
    }

    constructor(view) {
        super(view);

        this.scopeElement = null;
        this.drawerElement = null;
        this.isOpen = false;
    }

    // ---------------------------------------------------------------------
    // BIND
    // ---------------------------------------------------------------------

    onBind() {
        const htmlElement = this.domView.htmlElement;

        this.scopeElement =
            htmlElement.querySelector(`[name="${this.bindSettings.htmlContainer}"]`);

        this.drawerElement =
            htmlElement.querySelector(`[name="${this.bindSettings.htmlElement}"]`);

        if (!this.scopeElement || !this.drawerElement) {
            throw new Error("ToastBehavior: scope or drawer element not found.");
        }

        // Container setup
        this.scopeElement.classList.add("wsui-drawer-container");

        // Drawer setup
        this.drawerElement.classList.add("wsui-drawer");
        this.drawerElement.classList.add(`wsui-drawer-${this.bindSettings.slideFrom}`);
        this.drawerElement.classList.add("wsui-drawer-closed");

        // Size
        if (this.bindSettings.slideFrom === "left" || this.bindSettings.slideFrom === "right") {
            this.drawerElement.style.width = this.bindSettings.drawerSize ?? "30%";
            this.drawerElement.style.height = "100%";
        } else {
            this.drawerElement.style.height = this.bindSettings.drawerSize ?? "30%";
            this.drawerElement.style.width = "100%";
        }

        // Force initial off-screen state
        this.drawerElement.getBoundingClientRect();

        this.isOpen = false;
    }

    // ---------------------------------------------------------------------
    // ACTIONS
    // ---------------------------------------------------------------------

    openPanel() {
        if (this.isOpen) return;

        this.drawerElement.classList.remove("wsui-drawer-closed");
        this.drawerElement.classList.add("wsui-drawer-open");

        this.drawerElement.getBoundingClientRect();

        requestAnimationFrame(() => {
            this.drawerElement.style.transform = "translateX(0) translateY(0)";
        });

        this.isOpen = true;
    }

    closePanel() {
        if (!this.isOpen) return;

        const transform = {
            left:   "translateX(-100%)",
            right:  "translateX(100%)",
            top:    "translateY(-100%)",
            bottom: "translateY(100%)"
        }[this.bindSettings.slideFrom];

        this.drawerElement.style.transform = transform;

        const onEnd = () => {
            this.drawerElement.classList.add("wsui-drawer-closed");
        };

        this.drawerElement.addEventListener("transitionend", onEnd);

        // 🔑 Register listener as disposable
        this.registerDisposable(
            {
                dispose: () => {
                    this.drawerElement?.removeEventListener("transitionend", onEnd);
                }
            },
            {
                type: "DOM.event",
                event: "transitionend",
                purpose: "Toast close animation"
            }
        );

        this.isOpen = false;
    }

    togglePanel() {
        this.isOpen ? this.closePanel() : this.openPanel();
    }

    // ---------------------------------------------------------------------
    // UNBIND
    // ---------------------------------------------------------------------

    onUnbind() {
        if (this.scopeElement) {
            this.scopeElement.classList.remove("wsui-drawer-container");
        }

        if (this.drawerElement) {
            this.drawerElement.classList.remove(
                "wsui-drawer",
                "wsui-drawer-open",
                "wsui-drawer-closed",
                `wsui-drawer-${this.bindSettings.slideFrom}`
            );
            this.drawerElement.style.width = "";
            this.drawerElement.style.height = "";
            this.drawerElement.style.transform = "";
        }

        this.scopeElement = null;
        this.drawerElement = null;
        this.isOpen = false;
    }
}

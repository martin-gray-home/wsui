// wsui/behaviors/PushDrawerBehavior.js

import { ViewBinder } from "../view/ViewBinder.js";
import {Checkpoint} from "../core/Checkpoint.js";

export class PaneBehavior extends ViewBinder {

    static injectedStyleBlocks = new Set();

    static {
        this.injectStyles(`
            .wsui-push-drawer-container {
                display: flex;
                overflow: hidden;
                width: 100%;
                height: 100%;
            }

            .wsui-push-drawer {
                flex: 0 0 auto;
                overflow: hidden;
                transition: width 0.3s ease, height 0.3s ease;
            }

            .wsui-push-drawer-closed {
                pointer-events: none;
            }

            .wsui-push-drawer-left {
                flex-direction: row;
            }

            .wsui-push-drawer-right {
                flex-direction: row-reverse;
            }

            .wsui-push-drawer-top {
                flex-direction: column;
            }

            .wsui-push-drawer-bottom {
                flex-direction: column-reverse;
            }
        `);
    }

    constructor(view) {
        super(view);

        this.scopeElement = null;
        this.drawerElement = null;
        this.contentElement = null;

        this.isOpen = false;
        this.isHorizontal = true;
    }

    // ---------------------------------------------------------------------
    // BIND
    // ---------------------------------------------------------------------

    onBind() {
        const htmlElement = this.domView.htmlElement;

        this.htmlElement = htmlElement.querySelector(
            `[name="${this.bindSettings.htmlElement}"]`
        );

        Checkpoint.invariant(this.htmlElement, `Container htmlElement not found ${this.bindSettings.htmlElement}`)

        this.drawerElement = htmlElement.querySelector(
            `[name="${this.bindSettings.htmlDrawer}"]`
        );

        Checkpoint.invariant(this.drawerElement, `Container htmlElement not found ${this.bindSettings.drawerElement}`)

        this.contentElement = htmlElement.querySelector(
            `[name="${this.bindSettings.htmlContent}"]`
        );

        Checkpoint.invariant(this.contentElement, `Container htmlElement not found ${this.bindSettings.contentElement}`)

        const slideFrom = this.bindSettings.slideFrom ?? "left";

        this.isHorizontal = (slideFrom === "left" || slideFrom === "right");

        // Container setup
        this.htmlElement.classList.add(
            "wsui-push-drawer-container",
            `wsui-push-drawer-${slideFrom}`
        );

        // Drawer setup
        this.drawerElement.classList.add(
            "wsui-push-drawer",
            "wsui-push-drawer-closed"
        );

        // Initial closed size
        if (this.isHorizontal) {
            this.drawerElement.style.width = "0";
            this.drawerElement.style.height = "100%";
        } else {
            this.drawerElement.style.height = "0";
            this.drawerElement.style.width = "100%";
        }

        this.isOpen = false;
    }

    // ---------------------------------------------------------------------
    // ACTIONS
    // ---------------------------------------------------------------------

    openPane() {
        if (this.isOpen) {
            return;
        }

        this.drawerElement.classList.remove("wsui-push-drawer-closed");

        const size = this.bindSettings.drawerSize ?? "30%";

        if (this.isHorizontal) {
            this.drawerElement.style.width = size;
        } else {
            this.drawerElement.style.height = size;
        }

        this.isOpen = true;
    }

    closePane() {
        if (!this.isOpen) {
            return;
        }

        if (this.isHorizontal) {
            this.drawerElement.style.width = "0";
        } else {
            this.drawerElement.style.height = "0";
        }

        this.drawerElement.classList.add("wsui-push-drawer-closed");

        this.isOpen = false;
    }

    togglePane() {
        this.isOpen ? this.closePane() : this.openPane();
    }

    setPaneOpen(isOpen) {
        isOpen ? this.openPane() : this.closePane()
    }

    // ---------------------------------------------------------------------
    // UNBIND
    // ---------------------------------------------------------------------

    onUnbind() {
        if (this.scopeElement) {
            this.scopeElement.classList.remove(
                "wsui-push-drawer-container",
                `wsui-push-drawer-${this.bindSettings.slideFrom}`
            );
        }

        if (this.drawerElement) {
            this.drawerElement.classList.remove(
                "wsui-push-drawer",
                "wsui-push-drawer-closed"
            );
            this.drawerElement.style.width = "";
            this.drawerElement.style.height = "";
        }

        this.scopeElement = null;
        this.drawerElement = null;
        this.contentElement = null;
        this.isOpen = false;
    }
}

// wsui/behaviors/PopupElement.js
import { ViewBinder } from "../view/ViewBinder.js";

export class PopupElement extends ViewBinder {

    constructor(view) {
        super(view);
        this.popupName = null;
        this.actionsMap = {};
        this.element = null;
        this.context = null;
        this.visible = false;
    }

    popupElement(name) { this.popupName = name; return this; }
    withActions(map) { this.actionsMap = map || {}; return this; }

    onBind() {
        const root = this.view.root;

        this.element = root.querySelector(`[name="${this.popupName}"]`);
        if (!this.element) {
            throw new Error(`PopupElement: element [name="${this.popupName}"] not found`);
        }

        this.element.style.position = "absolute";
        this.element.hidden = true;

        for (const [actionName, handler] of Object.entries(this.actionsMap)) {
            const actionNode = this.element.querySelector(`[name="${actionName}"]`);
            if (!actionNode) continue;

            const clickHandler = (event) => {
                event.stopPropagation();
                handler(this.context);
                this.closePopup();
            };

            actionNode.addEventListener("click", clickHandler);
            this.unbinder.addUnbindingFunction(() =>
                actionNode.removeEventListener("click", clickHandler)
            );
        }
    }

    openAt(triggerNode, context) {
        this.context = context;

        const rect = triggerNode.getBoundingClientRect();
        this.element.style.top = `${rect.bottom + window.scrollY}px`;
        this.element.style.left = `${rect.left + window.scrollX}px`;

        this.element.hidden = false;
        this.visible = true;

        const outside = (event) => {
            if (!this.element.contains(event.target)) {
                this.closePopup();
            }
        };

        const escape = (event) => {
            if (event.key === "Escape") this.closePopup();
        };

        document.addEventListener("click", outside);
        document.addEventListener("keydown", escape);

        this.unbinder.addUnbindingFunction(() => {
            document.removeEventListener("click", outside);
            document.removeEventListener("keydown", escape);
        });
    }

    closePopup() {
        if (!this.visible) return;
        this.visible = false;
        this.element.hidden = true;
    }

    onUnbind() {
        this.element = null;
        this.context = null;
        this.visible = false;
    }
}

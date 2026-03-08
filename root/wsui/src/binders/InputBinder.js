// wsui/src/binders/InputBinder.js

import { ViewBinder } from "../view/ViewBinder.js";
import { Checkpoint } from "../core/Checkpoint.js";
import { Connection } from "../core/Connection.js";
import { InvocationContext } from "../core/InvocationContext.js";
import { ConnectorForElement } from "../core/ConnectorForElement.js";

export class InputBinder extends ViewBinder {

    onBind() {

        const { from, into, event } = this.bindSettings;

        Checkpoint.invariant(!!from, "InputBinder requires 'from'");
        Checkpoint.invariant(!!into, "InputBinder requires 'into'");

        this.bindableConnector =
            this.connectorFactory.create(from, this.bindContext);

        this.elementConnector =
            this.connectorFactory.create(into, this.bindContext);

        Checkpoint.invariant(
            this.elementConnector instanceof ConnectorForElement,
            "InputBinder 'into' must resolve to DOM element"
        );

        this.element = this.elementConnector.element;

        this.inputType = this.element.type;
        this.isCheckbox = this.inputType === "checkbox";
        this.domEventName =
            event || (this.isCheckbox ? "change" : "input");

        this.setupDomToState();
        this.setupStateToDom();
        this.initialSync();
    }

    // ----------------------------------------------------------
    // DOM → STATE
    // ----------------------------------------------------------

    setupDomToState() {

        this.domToStateConnection =
            new Connection({
                fromConnector: this.elementConnector,
                intoConnector: this.bindableConnector
            });

        this.domListener =
            this.handleDomEvent.bind(this);

        this.element.addEventListener(
            this.domEventName,
            this.domListener
        );

        this.registerDisposable(
            () => this.element.removeEventListener(
                this.domEventName,
                this.domListener
            ),
            "InputBinder DOM listener cleanup"
        );
    }

    /**
     * @param {any} domEvent
     */
    handleDomEvent(domEvent) {

        const value = this.readDomValue();

        const invocation =
            new InvocationContext({
                event: domEvent,
                value
            });

        // @ts-ignore
        this.domToStateConnection.transfer(
            invocation,
            this.bindContext
        );
    }

    readDomValue() {

        if (this.isCheckbox) {
            return this.element.checked;
        }

        if (this.inputType === "number") {
            const raw = this.element.value;
            return raw === "" ? null : Number(raw);
        }

        return this.element.value ?? "";
    }

    // ----------------------------------------------------------
    // STATE → DOM
    // ----------------------------------------------------------

    setupStateToDom() {

        this.stateToDomConnection =
            new Connection({
                fromConnector: this.bindableConnector,
                intoConnector: this.elementConnector
            });

        const subscription =
            this.bindableConnector.subscribe(
                this.handleStateNotification.bind(this)
            );

        this.registerDisposable(
            subscription,
            "InputBinder state subscription cleanup"
        );
    }

    /**
     * @param {any} notification
     */
    handleStateNotification(notification) {

        const invocation =
            new InvocationContext({
                trigger: notification
            });

        // @ts-ignore
        this.stateToDomConnection.transfer(
            invocation,
            this.bindContext
        );
    }

    // ----------------------------------------------------------
    // INITIAL SYNC
    // ----------------------------------------------------------

    initialSync() {

        const invocation =
            new InvocationContext();

        // @ts-ignore
        this.stateToDomConnection.transfer(
            invocation,
            this.bindContext
        );
    }
}
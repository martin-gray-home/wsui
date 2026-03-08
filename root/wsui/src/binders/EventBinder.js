// wsui/src/binders/EventBinder.js

import { Checkpoint } from "../core/Checkpoint.js";
import { ViewBinder } from "../view/ViewBinder.js";
import { Connection } from "../core/Connection.js";
import { ConnectorForElement } from "../core/ConnectorForElement.js";
import {InvocationContext} from "../core/InvocationContext.js";

/**
 * @inheritDoc
 */
export class EventBinder extends ViewBinder {

    /**
     * @inheritDoc
     * @param {HTMLElement} rootElement
     * @param {HTMLElement} viewElement
     */
    constructor(rootElement, viewElement) {
        super(rootElement, viewElement)

    }

    onBind() {
        const { from, event, into, mappings } = this.bindSettings;

        Checkpoint.invariant(!!from, "EventBinder requires 'from'");
        Checkpoint.invariant(!!event, "EventBinder requires 'event'");
        Checkpoint.invariant(
            !!into || !!mappings,
            "EventBinder requires 'into' or 'mappings'"
        );

        // --------------------------------------------------------------
        // SOURCE CONNECTOR (DOM ELEMENT)
        // --------------------------------------------------------------

        const fromConnector =
            this.connectorFactory.create(
                from,
                this.bindContext
            );

        Checkpoint.invariant(
            fromConnector.element || fromConnector instanceof ConnectorForElement,
            "EventBinder 'from' must resolve to a DOM element"
        );

        // --------------------------------------------------------------
        // CONNECTIONS
        // --------------------------------------------------------------

        /** @type {Connection[]} */
        const connections =  /** @type {Connection[]} */ [];

        if (into) {
            const intoConnector =
                this.connectorFactory.create(
                    into,
                    this.bindContext
                );

            connections.push(
                new Connection({
                    fromConnector,
                    intoConnector
                })
            );
        }

        if (mappings) {
            for (const [target, mapping] of Object.entries(mappings)) {

                const intoConnector =
                    this.connectorFactory.create(
                        target,
                        this.bindContext
                    );

                connections.push(
                    new Connection({
                        fromConnector,
                        intoConnector,
                        mapping
                    })
                );
            }
        }

        // --------------------------------------------------------------
        // SUBSCRIBE
        // --------------------------------------------------------------

        const disposable =
            fromConnector.subscribe((/** @type Event*/ domEvent) => {

                // ------------------------------------------------------
                // Determine event value payload
                // ------------------------------------------------------

                let value = fromConnector.read({ event: domEvent });

                // Dynamic invocation payload (NO structural fields here)
                const invocation = new InvocationContext({
                    event: domEvent,
                    value
                });

                // ------------------------------------------------------
                // Transfer with structural scope owned by Connection
                // ------------------------------------------------------

                for (const connection of connections) {
                    connection.transfer(invocation, this.bindContext);
                }
            });

        this.registerDisposable(disposable, "EventBinder disposed");
    }
}

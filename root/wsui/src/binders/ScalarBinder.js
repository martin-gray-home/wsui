// wsui/src/binders/ScalarBinder.js

import { ViewBinder } from "../view/ViewBinder.js";
import { Checkpoint } from "../core/Checkpoint.js";
import { Connection } from "../core/Connection.js";
import {InvocationContext} from "../core/InvocationContext.js";


export class ScalarBinder extends ViewBinder {

    onBind() {
        const { from, into, mapping, mappings } = this.bindSettings;

        Checkpoint.invariant(
            !!from,
            "ScalarBinder requires a 'from' value"
        );

        Checkpoint.invariant(
            !!into || !!mappings,
            "ScalarBinder requires either 'into' or 'mappings'"
        );

        // --------------------------------------------------------------
        // SOURCE CONNECTOR
        // --------------------------------------------------------------

        const fromConnector =
            this.connectorFactory.create(
                from,
                this.bindContext
            );

        // --------------------------------------------------------------
        // CONNECTIONS
        // --------------------------------------------------------------

        /** @type Connection[] */
        const connections = [];

        const hasMappings =
            mappings && Object.keys(mappings).length > 0;

        // Single target
        if (into && !hasMappings) {

            const intoConnector =
                this.connectorFactory.create(
                    into,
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

        // Multiple mapping targets
        if (hasMappings) {
            for (const [target, targetMapping] of Object.entries(mappings)) {

                const intoConnector =
                    this.connectorFactory.create(
                        target,
                        this.bindContext
                    );

                connections.push(
                    new Connection({
                        fromConnector,
                        intoConnector,
                        mapping: targetMapping
                    })
                );
            }
        }

        // --------------------------------------------------------------
        // INITIAL PROPAGATION (STRUCTURAL SCOPE PROVIDED)
        // --------------------------------------------------------------

        for (const connection of connections) {
            const invocationContext = new InvocationContext()
            connection.transfer(invocationContext, this.bindContext);
        }

        // --------------------------------------------------------------
        // SUBSCRIPTION (STRUCTURAL SCOPE PROVIDED)
        // --------------------------------------------------------------

        const disposable =
            fromConnector.subscribe((/** @type Event*/ notification) => {

                const invocationContext = new InvocationContext({
                    trigger: notification
                })

                for (const connection of connections) {
                    connection.transfer(invocationContext, this.bindContext);
                }
            });

        this.registerDisposable(disposable, "Disposing scalarBinder");
    }
}

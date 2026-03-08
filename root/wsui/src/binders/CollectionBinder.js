// wsui/src/binders/CollectionBinder.js

import { ViewBinder } from "../view/ViewBinder.js";
import { Checkpoint } from "../core/Checkpoint.js";
import { ViewCleanup } from "../view/ViewCleanup.js";
import { Bindable } from "../core/Bindable.js";
import { ConnectorFactory } from "../core/ConnectorFactory.js";
import { BindContext } from "../core/BindContext.js";
import { Connection } from "../core/Connection.js";
import { RowProjector } from "./RowProjector.js";
import { MapAdapter } from "./MapAdapter.js";
import { ArrayAdapter } from "./ArrayAdapter.js";
import { InvocationContext } from "../core/InvocationContext.js";

/**
 * @typedef {Object} CollectionOperation
 * @property {"set"|"delete"|"clear"} type
 * @property {any} [key]
 * @property {any} [value]
 */

export class CollectionBinder extends ViewBinder {

    /**
     * @type {any}
     */
    adapter;

    /**
     * @type {HTMLElement | undefined}
     */
    rowTemplate;

    /**
     * Stable insertion anchor for projected rows.
     * @type {Comment | undefined}
     */
    anchor;

    /**
     * Parent node that contains the anchor (projection container).
     * @type {ParentNode | undefined}
     */
    templateParent;

    /**
     * @type {any}
     */
    projector;

    onBind() {
        /** @type {any} */
        const bindSettingsAny = this.bindSettings;

        this.adapter = this.resolveAdapter();
        this.adapter?.validate(bindSettingsAny.from);

        this.rowTemplate = this.resolveRowTemplate();

        // Anchor-based projection: decouple projection from HTML child-tag semantics.
        this.installAnchorForTemplate(this.rowTemplate ?? new HTMLElement());

        this.projector = new RowProjector(
            /** @type {any} */ (this.templateParent)
        );

        /** @type {any} */
        const projector = this.projector;

        this.renderInitialRows();
        this.subscribeToCollection();
        this.subscribeToRedraw();

        if (bindSettingsAny.filter) {
            projector.setFilter(
                (/** @type {any} */ key, /** @type {any} */ entry) =>
                    !!bindSettingsAny.filter(
                        entry.valueBox.value,
                        key,
                        this.bindContext
                    )
            );
        }

        if (bindSettingsAny.sort) {
            projector.setSort(
                (/** @type {any} */ keyA,
                 /** @type {any} */ keyB,
                 /** @type {any} */ entryA,
                 /** @type {any} */ entryB) => {

                    const vA = entryA.valueBox.value;
                    const vB = entryB.valueBox.value;

                    return bindSettingsAny.sort(
                        vA,
                        vB,
                        keyA,
                        keyB,
                        this.bindContext
                    );
                }
            );
        }
    }

    onTrigger() {
        this.reconcileAllRows();
    }

    resolveAdapter() {
        /** @type {any} */
        const bindSettingsAny = this.bindSettings;

        const from = bindSettingsAny.from;

        Checkpoint.invariant(
            from instanceof Bindable,
            "CollectionBinder requires 'from' to be a Bindable"
        );

        const value = from.value;

        if (value instanceof Map) return new MapAdapter();
        if (Array.isArray(value)) return new ArrayAdapter();

        Checkpoint.invariant(false, "Unsupported Bindable collection type");
    }

    resolveRowTemplate() {
        /** @type {any} */
        const bindSettingsAny = this.bindSettings;

        const into = bindSettingsAny.into;

        const element =
            typeof into === "string"
                ? this.rootElement.querySelector(`[name="${into}"]`)
                : into;

        Checkpoint.invariant(
            element instanceof HTMLElement,
            "CollectionBinder requires a valid 'into' element"
        );

        return element;
    }

    /**
     * Replaces the template element with a stable comment anchor, and keeps the
     * template detached for cloning. This avoids reliance on container/row tag legality
     * (e.g. ul/li) and browser DOM auto-rewrite.
     *
     * @param {HTMLElement} template
     */
    installAnchorForTemplate(template) {
        const parentNode = template.parentNode;

        Checkpoint.invariant(
            !!parentNode,
            "CollectionBinder row template must have a parent node"
        );

        const anchor = document.createComment("wsui-collection-anchor");

        parentNode?.insertBefore(anchor, template);

        // Keep the template for cloning, but remove it from the DOM so projection
        // is always anchored at a stable insertion point.
        template.remove();

        this.anchor = anchor;
        /** @type {any} */ (this.templateParent) = parentNode;

        // Preserve your existing accessibility / inert intent.
        this.hideRow(template);
    }

    renderInitialRows() {
        this.reconcileAllRows();
    }

    subscribeToCollection() {
        /** @type {any} */
        const bindSettingsAny = this.bindSettings;

        /** @type {any} */
        const adapter = this.adapter;

        const disposable =
            adapter.subscribe(
                bindSettingsAny.from,
                /** @type {any} */ (this.handleCollectionOperation.bind(this))
            );

        this.registerDisposable(disposable, "");
    }

    subscribeToRedraw() {
        /** @type {any} */
        const bindSettingsAny = this.bindSettings;

        const trigger = bindSettingsAny.trigger;
        if (!trigger) return;

        const disposable =
            trigger.subscribe(() => this.reconcileAllRows());

        this.registerDisposable(disposable, "CollectionBinder disposed");
    }

    /**
     * @param {CollectionOperation} operation
     */
    handleCollectionOperation(operation) {
        switch (operation.type) {
            case "set":
                this.reconcileKey(operation.key, operation.value);
                return;
            case "delete":
                this.removeRow(operation.key);
                return;
            case "clear":
                this.clearAllRows();
                return;
        }
    }

    reconcileAllRows() {
        /** @type {any} */
        const bindSettingsAny = this.bindSettings;

        /** @type {any} */
        const adapter = this.adapter;

        /** @type {any} */
        const projector = this.projector;

        const bindable = bindSettingsAny.from;

        adapter.iterate(bindable, (/** @type {any} */ key, /** @type {any} */ value) => {
            this.reconcileKey(key, value);
        });

        for (const key of projector.keys) {
            if (!adapter.has(bindable, key)) {
                this.removeRow(key);
            }
        }

        projector.reproject();
    }

    /**
     * @param {any} key
     * @param {any} value
     */
    reconcileKey(key, value) {
        /** @type {any} */
        const projector = this.projector;

        const existing = projector.rows.get(key);

        if (existing) {
            existing.valueBox.value = value;

            for (const connection of existing.connections) {
                connection.transfer({}, existing.bindContext);
            }

            return;
        }

        const rowElement = this.cloneRowElementForKey(key);
        const entry = this.bindRow(rowElement, value, key);

        projector.put(key, entry);
    }

    /**
     * @param {any} key
     */
    removeRow(key) {
        /** @type {any} */
        const projector = this.projector;

        projector.delete(key);
    }

    clearAllRows() {
        /** @type {any} */
        const projector = this.projector;

        projector.clear();
    }

    /**
     * Clone the row template and insert it immediately after the anchor.
     * This avoids reliance on template being present in the DOM and avoids
     * container child-tag legality constraints.
     *
     * @param {any} key
     * @returns {HTMLElement}
     */
    cloneRowElementForKey(key) {
        /** @type {any} */
        const rowTemplate = this.rowTemplate;

        /** @type {HTMLElement} */
        const element = /** @type {any} */ (rowTemplate.cloneNode(true));

        // Insert after anchor (stable insertion point)
        const parentNode = /** @type {any} */ (this.anchor?.parentNode);
        Checkpoint.invariant(parentNode, "CollectionBinder anchor must have a parent node");

        parentNode.insertBefore(element, this.anchor?.nextSibling);

        return element;
    }

    /**
     * @param {HTMLElement} element
     */
    hideRow(element) {
        element.hidden = true;
        element.setAttribute("aria-hidden", "true");
        // /** @type {any} */ (element).inert = true;
    }

    /**
     * @param {HTMLElement} rowElement
     * @param {any} value
     * @param {any} key
     * @returns {any}
     */
    bindRow(rowElement, value, key) {
        /** @type {any} */
        const bindSettingsAny = this.bindSettings;

        const mappingsObject = bindSettingsAny.mappings ?? {};

        const cleanup = new ViewCleanup({
            viewName: this.viewElement?.constructor?.name ?? "UnknownView",
            binderName: "CollectionBinderRow"
        });

        /** @type {any} */
        const parentBindContextAny = this.bindContext;

        const rowBindContext =
            new BindContext(
                /** @type {any} */ ({
                    ...parentBindContextAny,
                    element: rowElement,
                    key,
                    value
                })
            );

        const rowConnectorFactory =
            new ConnectorFactory(rowElement);

        /** @type {any} */
        const viewElementAny = this.viewElement;

        if (viewElementAny?.applyDeclarationsScoped) {
            viewElementAny.applyDeclarationsScoped({
                rootElement: rowElement,
                viewElement: this.viewElement,
                bindContext: rowBindContext,
                viewCleanup: cleanup,
                connectorFactory: rowConnectorFactory
            });
        }

        const valueBox = { value };

        const fromConnector = {
            read: () => valueBox.value,
            write: () => {},
            subscribe: () => () => {},
            bindContext: rowBindContext
        };

        const connections = [];

        for (const [target, mapping] of Object.entries(mappingsObject)) {
            const intoConnector =
                rowConnectorFactory.create(target, rowBindContext);

            connections.push(
                new Connection({
                    fromConnector,
                    intoConnector,
                    mapping
                })
            );
        }

        for (const connection of connections) {
            const invocationContext = new InvocationContext({ value });

            connection.transfer(invocationContext, rowBindContext);
        }

        return {
            element: rowElement,
            cleanup,
            connections,
            valueBox,
            bindContext: rowBindContext
        };
    }
}

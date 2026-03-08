import * as wsui from "@wsui/wsui";

export class FieldChooserView extends wsui.ViewElement {

    constructor() {
        super();

        /** @type {wsui.Bindable<Map<string, Record<any,any>>> & Map<string, Record<any,any>>}*/
        this.availableFields = wsui.Cast.as(new wsui.Bindable(
            new Map([
                ["name",   { id: "name",   label: "Name" }],
                ["dob",    { id: "dob",    label: "Date of Birth" }],
                ["nhs",    { id: "nhs",    label: "NHS Number" }],
                ["gender", { id: "gender", label: "Gender" }]
            ]))
        );

        /** @type {wsui.Bindable<object[]> & object[]}*/
        this.selectedFields = wsui.Cast.as(new wsui.Bindable([]));
    }

    // -------------------------------------------------------------
    // TEMPLATE
    // -------------------------------------------------------------

    template() {
        return `
        <article class="card padding">
            <h2>Field Chooser</h2>

            <section style="display:grid; grid-template-columns:1fr 1fr; gap:1rem;">

                <!-- AVAILABLE -->
                <div class="card padding">
                    <h3>Available Fields</h3>

                    <ul class="border round">
                        <li name="availableRow"
                            draggable="true"
                            class="padding">
                            <span name="availableLabel"></span>
                        </li>
                    </ul>
                </div>

                <!-- SELECTED -->
                <div class="card padding">
                    <h3>Selected Fields</h3>

                    <div name="selectedDropZone"
                         class="border dashed round padding"
                         style="min-height:4rem;">

                        <ol name="selectedList">
                            <li name="selectedRow"
                                draggable="true"
                                class="padding">

                                <span name="selectedLabel"></span>

                                <button name="removeButton"
                                        class="small transparent">
                                    ✕
                                </button>

                            </li>
                        </ol>

                    </div>
                </div>

            </section>
        </article>
    `;
    }

    // -------------------------------------------------------------
    // BINDINGS
    // -------------------------------------------------------------

    onBind() {

        // ---------------- AVAILABLE (MAP) ----------------

        this.use(wsui.CollectionBinder).bind({
            from: this.availableFields,
            into: "availableRow",
            mappings: {
                "availableLabel": field => field.label
            }
        });

        // Encode source explicitly into text/plain (most compatible).
        // Format: "available:<mapKey>"
        this.use(wsui.EventBinder).bind({
            event: "dragstart",
            from: "availableRow",
            into: (value, context) => {
                wsui.Cast.as(context.event).dataTransfer.setData("text/plain", context.key);
            }
        });

        // ---------------- SELECTED (ARRAY) ----------------

        this.use(wsui.CollectionBinder).bind({
            from: wsui.Cast.as(this.selectedFields),
            into: "selectedRow",
            mappings: {
                "selectedLabel": (/** @type {Record<any,any>} */ field) => field.label
            }
        });

        // Format: "selected:<index>"
        this.use(wsui.EventBinder).bind({
            event: "dragstart",
            from: "selectedRow",
            into: (value, context) => {
                wsui.Cast.as(context.event).dataTransfer.setData(
                    "text/plain",
                    `selected:${context.key}`
                );
            }
        });

        this.use(wsui.EventBinder).bind({
            event: "click",
            from: "removeButton",
            into: (value, context) =>
                this.removeSelected(parseInt(context.key ?? ""))
        });

        // ---------------- DROP TARGETS ----------------

        // Allow dropping even when the list is empty (drop zone always exists)
        this.use(wsui.EventBinder).bind({
            event: "dragover",
            from: "selectedDropZone",
            into: (value, context) => context.event.preventDefault()
        });

        this.use(wsui.EventBinder).bind({
            event: "drop",
            from: "selectedDropZone",
            into: (value, context) => {
                this.dropOnSelected(wsui.Cast.as(context.event), parseInt(context.key ?? "0"))
            }
        });

        // Row-specific drop (insert / reorder). Only applies when rows exist.
        this.use(wsui.EventBinder).bind({
            event: "dragover",
            from: "selectedRow",
            into: (value, context) => context.event.preventDefault()
        });

        this.use(wsui.EventBinder).bind({
            event: "drop",
            from: "selectedRow",
            into: (value, context) =>
                this.dropOnSelected(wsui.Cast.as(context.event), wsui.Cast.as(context.key))
        });
    }

    // -------------------------------------------------------------
    // ACTIONS
    // -------------------------------------------------------------

    /**
     * @param {DragEvent} event
     * @param {number} targetIndex
     */
    dropOnSelected(event, targetIndex) {
        event.preventDefault();

        const key = event.dataTransfer?.getData("text/plain") || "";

        if (!this.availableFields.has(key)) return;

        const field = this.availableFields.get(key) ?? {};
        if (!field) return;

        this.availableFields.delete(key);

        if (targetIndex === null) {
            this.selectedFields.push(field);
        } else {
            this.selectedFields.splice(targetIndex, 0, field);
        }


    }

    /**
     * @param {number | undefined} index
     */
    removeSelected(index) {
        if (!index) return

        const [ field] = this.selectedFields.splice(index, 1);

        if (!field) return;

        const moved = wsui.Cast.as(field)

        this.availableFields.set(moved.id, moved);
    }
}

// -------------------------------------------------------------
// REGISTRATION
// -------------------------------------------------------------

wsui.ViewRegistry.register(
    "test:FieldChooserView",
    FieldChooserView,
    import.meta.url
);

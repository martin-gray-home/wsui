import * as wsui from "@wsui/wsui";

export class ShoppingListView extends wsui.ViewElement {

    constructor() {
        super();

        // -------------------------------------------------------------
        // STATE
        // -------------------------------------------------------------

        this.newItemName = new wsui.Bindable("");
        this.newItemQuantity = new wsui.Bindable(1);

        // Array-backed list (order matters)
        /** @type {wsui.Bindable<Record<any,any>[]> & Record<any,any>[]}*/
        this.items = wsui.Cast.as(new wsui.Bindable([]));

        // NEW: projection-only sort state
        this.sortMode = new wsui.Bindable("none"); // "none" | "asc" | "desc"
    }

    // -------------------------------------------------------------
    // TEMPLATE
    // -------------------------------------------------------------

    template() {
        return `
        <article class="card padding">
            <h2>Shopping List (Array Demo)</h2>

            <header>
                <nav>
                    <button name="sortNone" class="small">Unsorted</button>
                    <button name="sortAsc" class="small primary">Sort ↑</button>
                    <button name="sortDesc" class="small">Sort ↓</button>
                </nav>
            </header>

            <form name="addForm" >
                <input
                    name="itemNameInput"
                    placeholder="Item name">
                <input
                    name="itemQuantityInput"
                    type="number"
                    min="1">

                <button type="submit" >
                    Add
                </button>
            </form>

            <div class="responsive">
                <table>
                    <thead>
                        <tr>
                            <th>Item</th>
                            <th>Qty</th>
                            <th>Move</th>
                            <th>Delete</th>
                        </tr>
                    </thead>

                    <tbody>
                        <tr name="itemRow">
                            <td>
                                <span name="itemName"></span>
                            </td>

                            <td>
                                <span name="itemQuantity"></span>
                            </td>

                            <td>
                                <button name="moveUp" >↑</button>
                                <button name="moveDown" >↓</button>
                            </td>

                            <td >
                                <button name="removeButton"                     >
                                    ✕
                                </button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </article>
    `;
    }

    // -------------------------------------------------------------
    // BINDINGS
    // -------------------------------------------------------------

    onBind() {

        // ---------------------------------------------------------
        // CONTROLLED INPUTS
        // ---------------------------------------------------------

        this.use(wsui.InputBinder).bind({
            from: this.newItemName,
            into: "itemNameInput"
        });

        this.use(wsui.InputBinder).bind({
            from: this.newItemQuantity,
            into: "itemQuantityInput"
        });

        // ---------------------------------------------------------
        // ADD ITEM
        // ---------------------------------------------------------

        this.use(wsui.EventBinder).bind({
            event: "submit",
            from: "addForm",
            into: (value, context) => {
                context.event.preventDefault();
                this.addItem();
            }
        });

        // ---------------------------------------------------------
        // SORT MODE BUTTONS → UPDATE STATE ONLY
        // ---------------------------------------------------------

        this.use(wsui.EventBinder).bind({
            event: "click",
            from: "sortNone",
            into: () => this.sortMode.set("none")
        });

        this.use(wsui.EventBinder).bind({
            event: "click",
            from: "sortAsc",
            into: () => this.sortMode.set("asc")
        });

        this.use(wsui.EventBinder).bind({
            event: "click",
            from: "sortDesc",
            into: () => this.sortMode.set("desc")
        });

        // ---------------------------------------------------------
        // ARRAY → ROWS  (SORT IS DRIVEN BY sortMode + trigger)
        // ---------------------------------------------------------

        this.use(wsui.CollectionBinder).bind({
            from: this.items,
            into: "itemRow",
            trigger: this.sortMode,

            // Sort reads sortMode dynamically
            /**
             * @param {Record<any,any>} left
             * @param {Record<any,any>} right
             * @return {number}
             */
            sort: (left, right) => {
                const mode = this.sortMode.get();

                if (mode === "none") {
                    return 0;          // preserve array order
                }

                const direction = mode === "asc" ? 1 : -1;
                return direction *
                    left.name.localeCompare(right.name);
            },

            mappings: {
                "itemName": (item) => item.name,
                "itemQuantity": item => item.quantity
            }
        });

        // ---------------------------------------------------------
        // ROW ACTIONS (INDEX-BASED)
        // ---------------------------------------------------------

        this.use(wsui.EventBinder).bind({
            event: "click",
            from: "moveUp",
            into: (value, context) =>
                this.moveItem(parseInt(context.key ?? "0"), -1)
        });

        this.use(wsui.EventBinder).bind({
            event: "click",
            from: "moveDown",
            into: (value, context) =>
                this.moveItem(parseInt(context.key ?? "0"), +1)
        });

        this.use(wsui.EventBinder).bind({
            event: "click",
            from: "removeButton",
            into: (value, context) =>
                this.removeItem(parseInt(context.key ?? "0"))
        });
    }

    // -------------------------------------------------------------
    // ACTIONS
    // -------------------------------------------------------------

    addItem() {
        const name = this.newItemName.get().trim();
        const quantity = this.newItemQuantity.get();

        if (!name || quantity <= 0) {
            return;
        }

        this.items.push({ name, quantity });

        this.newItemName.set("");
        this.newItemQuantity.set(1);
    }

    /**
     * @param {number} index
     */
    removeItem(index) {

        this.items.splice(index, 1);
    }

    /**
     * @param {number} index
     * @param {number} delta
     */
    moveItem(index, delta) {
        const target = index + delta;

        if (
            index < 0 ||
            index >= this.items.length ||
            target < 0 ||
            target >= this.items.length
        ) {
            return;
        }

        const [item] = this.items.splice(index, 1);
        this.items.splice(target, 0, item);
    }
}

// -------------------------------------------------------------
// REGISTRATION
// -------------------------------------------------------------

wsui.ViewRegistry.register(
    "test:ShoppingListView",
    ShoppingListView,
    import.meta.url
);

import * as wsui from "@wsui/wsui";

export class LifecycleTestView extends wsui.ViewElement {

    constructor() {
        super();

        // Input buffer
        this.inputValue = new wsui.Bindable("");

        /** @type {wsui.Bindable<Map<string, Record<any,any>>> & Map<string, Record<any,any>>}*/
        this.items = wsui.Cast.as(new wsui.Bindable(new Map()));
    }

    // ------------------------------------------------------------------
    // TEMPLATE
    // ------------------------------------------------------------------

    template() {
        return `
            <article>
                <h2>Lifecycle Map → Nested View Test</h2>

                <input
                    name="input"
                    placeholder="Type and click Add">

                <button name="addButton">Add</button>

                <hr>

                <section>
                    <div name="row">
                        <test-lifecycle-nested-view></test-lifecycle-nested-view>
                        <br>
                        <div name="somethingInRow"></div>
                    </div>
                </section>
            </article>
        `;
    }

    // ------------------------------------------------------------------
    // BIND
    // ------------------------------------------------------------------

    onBind() {

        // INPUT → BUFFER
        this.use(wsui.EventBinder).bind({
            event: "input",
            from: "input",
            into: (value, context) => {
                this.inputValue.set(value);
            }
        });

        this.use(wsui.ScalarBinder).bind({
            into: "input",
            from: this.inputValue
        });



        // ADD → MAP
        this.use(wsui.EventBinder).bind({
            event: "click",
            from: "addButton",
            into: (value, context) => {
                const text = this.inputValue.get()

                this.items.set(crypto.randomUUID(), { text });

                this.inputValue.set("");
            }
        });

        // MAP → ROWS → NESTED VIEW
        this.use(wsui.CollectionBinder).bind({
            from: this.items,
            into: "row",
            mappings: {
                "test-lifecycle-nested-view:nestedValue": (item) => item.text,
                "row.somethingInRow": (item) => item.text
            }
        });
    }
}

wsui.ViewRegistry.register(
    "test:LifecycleTestView",
    LifecycleTestView,
    import.meta.url
);

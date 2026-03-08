import * as wsui from "@wsui/wsui";

export class CoreBinderTestView extends wsui.ViewElement {

    constructor() {
        super();

        this.text  = new wsui.Bindable("Hello");
        this.number = new wsui.Bindable(10);

        this.user = new wsui.Bindable({
            name: "Alice",
            email: "alice@example.com"
        });

        this.users = new wsui.Bindable(
            new Map([
                ["a", { name: "Alice", email: "alice@example.com" }],
                ["b", { name: "Bob",   email: "bob@example.com" }]
            ])
        );
    }

    // -----------------------------------------------------------------
    // TEMPLATE
    // -----------------------------------------------------------------

    template() {
        return `
        <article class="card padding">
            <h2>Binder Test</h2>

            <div class="grid">
                <div class="field">
                    <label>Title</label>
                    <input name="titleInput" type="text">
                </div>

                <div class="field">
                    <label>Number</label>
                    <input name="numberInput" type="number">
                </div>
            </div>

            <div class="divider"></div>

            <section>
                <h3>Output</h3>
                <div class="grid">
                    <div>
                        <small>Title</small>
                        <div class="bold" name="titleOutput"></div>
                    </div>

                    <div>
                        <small>Double</small>
                        <div class="bold" name="numberOutput"></div>
                    </div>
                </div>
            </section>

            <div class="divider"></div>

            <section class="card padding">
                <h3>User (ObjectBinder)</h3>

                <div name="userSection" class="grid">
                    <div>
                        <small>Name</small>
                        <div class="bold" name="userName"></div>
                    </div>

                    <div>
                        <small>Email</small>
                        <div class="bold" name="userEmail"></div>
                    </div>
                </div>
            </section>

            <div class="divider"></div>

            <section>
                <h3>Users (MapBinder)</h3>

                <!-- template row -->
                <article class="card padding" name="userRow">
                    <div class="grid">
                        <div>
                            <small>Name</small>
                            <div class="bold" name="userName"></div>
                        </div>

                        <div>
                            <small>Email</small>
                            <div class="bold" name="userEmail"></div>
                        </div>
                    </div>
                </article>
            </section>
        </article>
    `;
    }

    // -----------------------------------------------------------------
    // BIND
    // -----------------------------------------------------------------

    onBind() {

        // Title input → scalar replace
        this.use(wsui.EventBinder).bind({
            event: "input",
            from: "titleInput",
            into: (value) =>
                this.text.set(value)
        });

        // Number input → scalar replace
        this.use(wsui.EventBinder).bind({
            event: "input",
            from: "numberInput",
            into: (value, context) =>
                this.number.set(Number(value) * 2)
        });

        // Scalars → output
        this.use(wsui.ScalarBinder).bind({
            from: this.text,
            into: "titleOutput"
        });

        this.use(wsui.ScalarBinder).bind({
            from: this.number,
            into: "numberOutput"
        });

        // Object → section
        this.use(wsui.ScalarBinder).bind({
            from: this.user,
            into: "userSection",
            mappings: {
                "userSection.userName":  (user) => user.name,
                "userSection.userEmail": (user) => user.email
            }
        });

        // Map → rows
        this.use(wsui.CollectionBinder).bind({
            from: this.users,
            into: "userRow",
            mappings: {
                "userRow.userName":  (user) => user.name,
                "userRow.userEmail": (user) => user.email
            }
        });
    }
}

wsui.ViewRegistry.register(
    "test:CoreBinderTestView",
    CoreBinderTestView,
    import.meta.url
);

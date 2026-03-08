import * as wsui from "@wsui/wsui";

export class TodoView extends wsui.ViewElement {

    constructor() {
        super();

        // State
        this.newTodoText = new wsui.Bindable("");

        this.filter = new wsui.Bindable("all");

        /** @type {wsui.Bindable<Map<string,Record<any,any>>> & Map<string,Record<any,any>>}*/
        this.todos = wsui.Cast.as(new wsui.Bindable(new Map()));
    }

    // -----------------------------------------------------------------
    // TEMPLATE
    // -----------------------------------------------------------------

    template() {
        return `
        <article class="card padding">
            <header class="margin">
                <h2>To Do List</h2>

                <form name="addForm" class="field border round padded">
                    <input
                        name="newTodoInput"
                        placeholder="What needs to be done?"
                        autofocus>
                </form>

                <nav class="row wrap gap margin">
                    <button name="filterAll" class="small primary">
                        Show All
                    </button>
                    <button name="filterActive" class="small">
                        Show Active
                    </button>
                    <button name="filterCompleted" class="small">
                        Show Completed
                    </button>
                    <button name="clearCompleted"
                            class="small error">
                        Clear Completed
                    </button>
                </nav>
            </header>

            <section name="mainSection" class="margin">

                <div class="row gap align-center margin">
                    <span class="bold" name="remainingCount"></span>
                    <span>items left</span>
                </div>

                <div class="responsive">
                    <table name="todoList" class="striped border round">
                        <thead>
                            <tr>
                                <th>Completed</th>
                                <th>Task</th>
                                <th>Delete</th>
                            </tr>
                        </thead>

                        <tbody>
                            <tr name="todoRow">

                                <td>
                                    <label class="checkbox">
                                        <input
                                            type="checkbox"
                                            name="toggleCompleted">
                                        <span></span>
                                    </label>
                                </td>

                                <td>
                                    <label name="todoLabel"></label>
                                </td>

                                <td>
                                    <button
                                        name="removeButton"
                                        class="circle transparent small">
                                        ✕
                                    </button>
                                </td>

                            </tr>
                        </tbody>

                    </table>
                </div>

            </section>
        </article>
    `;
    }

    // -----------------------------------------------------------------
    // BIND
    // -----------------------------------------------------------------

    onBind() {

        this.use(wsui.InputBinder).bind({
            from: this.newTodoText,
            into: "newTodoInput"
        });


        this.use(wsui.ScalarBinder).bind({
            from: this.todos,
            into: "remainingCount",
            mappings: {
                "remainingCount": (todos) => todos?.size ?? 0
            }
        });

        this.use(wsui.EventBinder).bind({
            event: "submit",
            from: "addForm",
            into: (value, context) => {
                context.event.preventDefault();
                this.addTodo();
            }
        });

        // Map → rows
        this.use(wsui.CollectionBinder).bind({
            from: this.todos,
            into: "todoRow",
            trigger: this.filter, //
            filter: (todo, view) => {
                switch (this.filter.get()) {
                    case "active": return  !todo.completed;
                    case "completed": return todo.completed;
                    case "all": return true;
                }
            },
            mappings: {
                "todoLabel": (todo) => todo.text,
                "toggleCompleted.checked": (todo) => todo.completed
            }
        });

        // Row actions
        this.use(wsui.EventBinder).bind({
            event: "click",
            from: "removeButton",
            into: (value, context) =>
                this.removeTodo(context.key ?? "")
        });

        this.use(wsui.EventBinder).bind({
            event: "change",
            from: "toggleCompleted",
            into: (value, context) =>
                this.toggleCompleted(context.key ?? "")
        });

        // Filters
        this.use(wsui.EventBinder).bind({
            event: "click",
            from: "filterAll",
            into: () => this.filter.set("all")
        });

        this.use(wsui.EventBinder).bind({
            event: "click",
            from: "filterActive",
            into: () => this.filter.set("active")
        });

        this.use(wsui.EventBinder).bind({
            event: "click",
            from: "filterCompleted",
            into: () => this.filter.set("completed")
        });

        // Clear completed
        this.use(wsui.EventBinder).bind({
            event: "click",
            from: "clearCompleted",
            into: () => this.clearCompleted()
        });

    }

    // -----------------------------------------------------------------
    // ACTIONS
    // -----------------------------------------------------------------

    addTodo() {
        const text = this.newTodoText.get().trim();
        if (!text) {
            return;
        }

        this.todos.set(
            crypto.randomUUID(),
            { text, completed: false }
        );

        this.newTodoText.set("");
    }

    /**
     * @param {string} key
     */
    toggleCompleted(key) {
        const todo = this.todos.get(key);
        if (!todo) {
            return;
        }

        todo.completed = !todo.completed;
        this.todos.set(key, todo);
    }

    /**
     * @param {string} key
     */
    removeTodo(key) {
        this.todos.delete(key);
    }

    clearCompleted() {
        for (let [key, todo] of this.todos) {
            todo.completed = false;
            this.todos.set(key, todo);
        }
        this.filter.set("all")
    }
}

wsui.ViewRegistry.register(
    "test:TodoView",
    TodoView,
    import.meta.url
);

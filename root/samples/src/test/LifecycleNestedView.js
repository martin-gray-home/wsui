import * as wsui from "@wsui/wsui";

export class LifecycleNestedView extends wsui.ViewElement {

    constructor() {
        super();
        this.nestedValue = new wsui.Bindable("nested");
    }

    template() {
        return `
            <div>
                Nested view:
                <span name="nestedValue"></span>
            </div>
        `;
    }

    onBind() {
        this.use(wsui.ScalarBinder).bind({
            from: this.nestedValue,
            into: "nestedValue"
        });
    }
}

wsui.ViewRegistry.register(
    "test:LifecycleNestedView",
    LifecycleNestedView,
    import.meta.url
);

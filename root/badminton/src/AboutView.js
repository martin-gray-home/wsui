import * as wsui from "@wsui/wsui";
import {Bindable} from "@wsui/wsui";

export class AboutView extends wsui.ViewElement {

    /** @type {wsui.Bindable<string[]> & string[]} */
    aboutItems

    constructor() {
        super();

        // Create a place for our items
        //
        this.aboutItems = wsui.Cast.as(new wsui.Bindable([]));
    }

    template() {
        return `
            <section class="grid">
                <article>
                    <h3>About Us</h3>
                    <section name="aboutItems">
                        <div name="aboutRow">
                            <p name="aboutText"></p>
                        </div>
                    </section>
                </article>
            </section>
        `;
    }

    // Load our list items
    //
    async onInit() {
        this.aboutItems.push("This Item")
        this.aboutItems.push("That Item")
        this.aboutItems.push("Other Item")
    }

    // Bind the list to the UI to display it
    //
    onBind() {
        this.use(wsui.CollectionBinder).bind({
                from: this.aboutItems,
                into: "aboutRow",
                mappings: {
                    "aboutText": (item) => item
                }
            }
        )
    }
}

wsui.ViewRegistry.register(
    "badminton",
    AboutView,
    import.meta.url
);
import * as wsui from "@wsui/wsui";

export class ContactView extends wsui.ViewElement {

    template() {
        return `
            <section class="grid">
                <article>
                    <h3>Contacts</h3>
                    <p>Contacts will go here</p>
                </article>
            </section>
        `;
    }
}

wsui.ViewRegistry.register(
    "badminton",
    ContactView,
    import.meta.url
);
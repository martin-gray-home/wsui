import * as wsui from "@wsui/wsui";

export class SessionsView extends wsui.ViewElement {

    template() {
        return `
            <section class="grid">
                <article>
                    <h3>Sessions</h3>
                    <p>Sessions go he</p>
                </article>
            </section>
        `;
    }
}

wsui.ViewRegistry.register(
    "badminton",
    SessionsView,
    import.meta.url
);
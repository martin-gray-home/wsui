import * as wsui from "@wsui/wsui";

export class MembersView extends wsui.ViewElement {

    template() {
        return `
            <section class="grid">
                <article>
                    <h3>Members</h3>
                    <p>Member details go here</p>
                </article>
            </section>
        `;
    }
}

wsui.ViewRegistry.register(
    "badminton",
    MembersView,
    import.meta.url
);
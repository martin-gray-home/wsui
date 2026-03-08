import * as wsui from "@wsui/wsui";

export class HomeView extends wsui.ViewElement {

    template() {
        return `
            <section class="grid">
                <article>
                    <h3>About Us</h3>
                    <p>A club for playing badminton.</p>
                </article>
                <article>
                    <h3>News</h3>
                    <p>Latest club updates and announcements.</p>
                </article>
            </section>
        `;
    }
}

wsui.ViewRegistry.register(
    "badminton:HomeView",
    HomeView,
    import.meta.url
);
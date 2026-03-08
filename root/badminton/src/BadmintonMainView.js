import * as wsui from "@wsui/wsui";

export class BadmintonMainView extends wsui.ViewElement {

    constructor() {
        super();

        // ---------------------------------------------------------
        // STATE
        // ---------------------------------------------------------

        this.currentPage = new wsui.Bindable("home");

        this.sessions = new wsui.Bindable([]);
        this.results = new wsui.Bindable([]);
        this.rankings = new wsui.Bindable([]);

        // ---------------------------------------------------------
        // ROUTING
        // ---------------------------------------------------------

        this.routeMap = {
            home: "badminton-home-view",
            about: "badminton-about-view",
            sessions: "badminton-sessions-view",
            members: "badminton-members-view",
            results: "badminton-results-view",
            rankings: "badminton-rankings-view",
            contact: "badminton-contact-view"
        };

        // ---------------------------------------------------------
        // OPENAPI / SHEETS
        // ---------------------------------------------------------

        this.apiSpec = new wsui.OpenApiSpecification();

        // Register CSV parser
        this.apiSpec.registerPayloadParser(
            new wsui.CsvPayloadParser({ autoType: true })
        );

        this.sessionsProvider = undefined;
        this.resultsProvider = undefined;
        this.rankingsProvider = undefined;
    }

    template() {
        return `
            <header name="badminton">
                <nav>
                    <ul>
                        <li><h1>Somewhere Badminton</h1></li>
                        <li><a name="home">Home</a></li>
                        <li><a name="about">About</a></li>
                        <li><a name="members">Members</a></li>
                        <li><a name="results">Results</a></li>
                        <li><a name="rankings">Rankings</a></li>
                        <li><a name="contact">Contact</a></li>
                    </ul>
                </nav>

                <section class="banner">
                    <img
                        src="../assets/badminton-banner.png"
                        alt="Badminton image"
                        style="width:100%; height:120px; object-fit:cover; display:block;"
                    >
                </section>
            </header>

            <main>
                <article name="pageContainer"></article>
            </main>

            <footer>
                <ul><small>WSUI user interface</small></ul>
            </footer>
        `;
    }

    async onInit() {
        await this.initialiseApi();
        await this.loadData();
    }

    async initialiseApi() {

        // Load your OpenAPI spec JSON
        await this.apiSpec.loadSpecification(
            new URL("../api/sheets.json", import.meta.url),
            new URL(
                "https://docs.google.com/spreadsheets/d/e/2PACX-1vSlrtlVxHbOhx-YV81zdZyH2qu1Svz4J9L9Ud1cnMmz0tsuXEsgjjZQyeGH2S3YACbGpCb-sr2Ea5i4/pub?output=csv",
                window.location.href
            )
        );

        this.sessionsProvider =
            wsui.OpenApiOperationProvider.createOpenApiProvider(
                this.apiSpec,
                "getSessions"
            );

        this.resultsProvider =
            wsui.OpenApiOperationProvider.createOpenApiProvider(
                this.apiSpec,
                "getResults"
            );

        this.rankingsProvider =
            wsui.OpenApiOperationProvider.createOpenApiProvider(
                this.apiSpec,
                "getRankings"
            );
    }

    async loadData() {

        try {

            const sessions =
                await this.sessionsProvider?.execute();

            const results =
                await this.resultsProvider?.execute();

            const rankings =
                await this.rankingsProvider?.execute();

            this.sessions.set(sessions);
            this.results.set(results);
            this.rankings.set(rankings);

        } catch (error) {
            console.error("Failed to load Sheets data", error);
        }
    }

    onBind() {

        // ---------------------------------------------------------
        // NAVIGATION
        // ---------------------------------------------------------

        for (const [page] of Object.entries(this.routeMap)) {
            this.use(wsui.EventBinder).bind({
                event: "click",
                from: page,
                into: () => this.currentPage.set(page),
            });
        }

        // ---------------------------------------------------------
        // ROUTER
        // ---------------------------------------------------------

        this.use(wsui.RouterBinder).bind({
            from: this.currentPage,
            into: "pageContainer",
            mappings: this.routeMap
        });
    }
}

wsui.ViewRegistry.register(
    "badminton:MainView",
    BadmintonMainView,
    import.meta.url
);
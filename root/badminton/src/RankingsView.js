import * as wsui from "@wsui/wsui";
import {RankingCalculations} from "./RankingCalculations.js";



export class RankingsView extends wsui.ViewElement {

    rankingCalculations

    constructor() {
        super();

        /**
         *
         * @type {wsui.Bindable<any>}
         */
        this.results = new wsui.Bindable([

        ])
        this.rankings = new wsui.Bindable([

        ])
        this.rankingCalculations = new RankingCalculations()
    }

    template() {
        return `
            <section class="grid">
                <article>
                    <h3>Rankings</h3>
                    <p>Ranking details go here</p>
                </article>
            </section>
        `;
    }
}

wsui.ViewRegistry.register(
    "badminton",
    RankingsView,
    import.meta.url
);
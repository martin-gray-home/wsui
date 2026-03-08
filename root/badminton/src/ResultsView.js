import * as wsui from "@wsui/wsui";

export class ResultsView extends wsui.ViewElement {

    template() {
        return `
            <section class="grid">
                <article>
                    <h3>Enter New Results</h3>
                    <form name="resultForm">
                        <label style="display: flex; align-items: center; column-gap: 1rem;">
                            Player
                            <input name="playInput"
                                   placeholder="Name of player">
                        
                        </label>                        
                        <label style="display: flex; align-items: center; column-gap: 1rem;">
                            Team
                            <input name="teamInput"
                                   placeholder="Name of team">
                        
                        </label>                        
                        <label style="display: flex; align-items: center; column-gap: 1rem;">
                            Score
                            <input name="teamInput"
                                   placeholder="Scores">
                        
                        </label>                        
                    </form>
                </article>
                <article>
                    <h3>Latest Results</h3>
                    <p>Results will be here</p>
                </article>
            </section>
        `;
    }

    onBind() {
        this.use(wsui.EventBinder).bind({
            event: "click",
            from: "resultForm",
            into: (value, context) => {
                context.event.preventDefault()
            }
        });

    }
}



wsui.ViewRegistry.register(
    "badminton",
    ResultsView,
    import.meta.url
);
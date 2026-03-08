import * as wsui from "@wsui/wsui";

export class LocationView extends wsui.ViewElement {

    constructor() {
        super();

        // ---------------------------------------------------------
        // STATE
        // ---------------------------------------------------------

        this.locationQuery = new wsui.Bindable("");

        /** @type {wsui.Bindable<Record<any,any>> & Record<any,any>}*/
        this.geocodeResult = new wsui.Bindable({})

        this.error = new wsui.Bindable(null);

        // ---------------------------------------------------------
        // PROVIDERS
        // ---------------------------------------------------------

        this.geocodeApiSpecification = new wsui.OpenApiSpecification();

        /** @type {wsui.OpenApiOperationProvider | undefined} */
        this.geocodeApi = undefined;

        // ---------------------------------------------------------
        // TASKS
        // ---------------------------------------------------------

        /** @type {wsui.Task<Record<any,any>>} */
        this.geocodeTask = new wsui.Task(
            /** @param {{signal: AbortSignal}} options */
            async (options) => {
                return this.geocodeApi?.execute(
                    {
                        key: this.sessionKey(),
                        q: this.locationQuery.get(),
                        pretty: 1,
                        no_annotations: 1
                    },
                    options.signal
                );
            }
        );

    }

    sessionKey() {
        return "fb00e027108341338c4869c5e66922b5";
    }

    // -------------------------------------------------------------
    // TEMPLATE
    // -------------------------------------------------------------

    template() {
        return `
        <article >
            <h2>Geo-Locator</h2>
            
            <section>
                <label style="display: flex; align-items: center; column-gap: 1rem;" hidden>
                    Error
                    <textarea>
                    
                    </textarea>
                </label>
            </section>
            
            <form name="inputLocation">
                <label style="display: flex; align-items: center; column-gap: 1rem;">
                    Location
                    <input name="locationInput"
                           placeholder="Enter city or address">
                
                </label>
            </form>

            
            <table name="geocodeResult">
                <tr>
                    <td><label align="right">Place</label></td> <td><a name="mapText"></a><td>                
                </tr>
                <tr>
                    <td><label align="right">Latitude</label></td> <td><input name="latitudeText" readonly><td>                
                </tr>
                <tr>
                    <td><label align="right">Longitude</label></td> <td><input name="longitudeText" readonly><td>                
                </tr>
                <tr>
                    <td><label align="right">Type</label></td> <td><input name="placeType" readonly><td>                
                </tr>
                <tr>
                    <td><label align="right">Country</label></td> <td><input name="countryText" readonly><td>                
                </tr>
                <tr>
                    <td><label align="right">Continent</label></td> <td><input name="continentText" readonly><td>                
                </tr>
            </table>

        </article>
    `;
    }

    // -------------------------------------------------------------
    // INIT
    // -------------------------------------------------------------

    async onInit() {

        await this.geocodeApiSpecification.loadSpecification(
            new URL('./api/geocode.json', import.meta.url),
            new URL("https://api.opencagedata.com/")
        );

        this.geocodeApi =
            wsui.OpenApiOperationProvider.createOpenApiProvider(
                this.geocodeApiSpecification,
                "getGeocode"
            );
    }

    // -------------------------------------------------------------
    // BIND
    // -------------------------------------------------------------

    onBind() {


        // ---------------- LOCATION INPUT ----------------

        this.use(wsui.InputBinder).bind({
            from: this.locationQuery,
            into: "locationInput"
        });


        // When form is submitted we grab the input and use it.

        this.use(wsui.EventBinder).bind({
            event: "submit",
            from: "inputLocation",
            into: (value, context) => {
                context.event.preventDefault(); // Stops form resetting page
                this.geocodeTask.run({
                    policy: wsui.Task.Policy.CANCEL_PREVIOUS,
                    delayMs: 500
                });
            }
        });


        // ---------------- GEOCODE RESULT → LAT/LNG ----------------

        this.use(wsui.ScalarBinder).bind({
            from: this.geocodeTask.result,
            into: (/** @type {{ results: Record<any, any>[]; }} */ value,/** @type {any} */ context) => {
                this.geocodeResult.set(value?.results[0])
            }
        });

        this.use(wsui.ScalarBinder).bind({
            from: this.geocodeResult,
            into: "geocodeResult",
            mappings: {
                "mapText.href" : (result) => `https://www.google.com/maps/search/?api=1&query=${result?.geometry.lat},${result?.geometry.lng}`,
                "mapText.textContent" : (result) => result?.components.city ?? result?.components[result?.components._type],
                "placeType" : (result) => result?.components._type,
                "countryText" : (result) => result?.components.country ?? "",
                "continentText" : (result) => result?.components.continent ?? "",
                "latitudeText" : (result) => result?.geometry.lat ?? "",
                "longitudeText" : (result) => result?.geometry.lng ?? "",
            }
        });


    }


}

wsui.ViewRegistry.register(
    "test:WeatherView",
    LocationView,
    import.meta.url
);

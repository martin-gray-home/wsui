// wsui/src/binders/RouterBinder.js

import { ViewBinder } from "../view/ViewBinder.js";
import { Checkpoint } from "../core/Checkpoint.js";
import { Bindable } from "../core/Bindable.js";
import { Cast } from "../core/Cast.js";

export class RouterBinder extends ViewBinder {

    /** @type {Bindable<string>} */
    state= new Bindable("")

    /** @type {HTMLElement} */
    // @ts-ignore
    containerElement

    /** @type {Record<string,string>} */
    routeMap= {}

    /** @type {string} */
    defaultRoute = "";

    /** @type {"hash"|"history"} */
    mode = "hash";

    /** @type {() => boolean} */
    unsubscribeState = () => { return true };

    // ------------------------------------------------------------
    // LIFECYCLE
    // ------------------------------------------------------------

    onBind() {
        this.initializeSettings();
        this.resolveContainer();
        this.registerUrlListener();
        this.subscribeToState();
        this.syncInitialRoute();
    }

    onUnbind() {
        if (this.unsubscribeState) {
            this.unsubscribeState();
        }
    }

    // ------------------------------------------------------------
    // INITIALIZATION
    // ------------------------------------------------------------

    initializeSettings() {

        const settings = this.bindSettings;

        Checkpoint.invariant(
            settings.from instanceof Bindable,
            "RouterBinder requires 'from' to be a Bindable<string>"
        );

        this.state = Cast.as(settings.from, item => item instanceof Bindable);
        this.routeMap = Cast.as(settings.mappings);
        this.defaultRoute = Object.keys(this.routeMap)[0] || "";

        Checkpoint.invariant(
            !!settings.into,
            "RouterBinder requires an 'into' container"
        );
    }

    resolveContainer() {

        const into = this.bindSettings.into;

        const element =
            typeof into === "string"
                ? this.rootElement.querySelector(`[name="${into}"]`)
                : into;

        this.containerElement = Cast.as(element, item => item instanceof HTMLElement);
    }

    // ------------------------------------------------------------
    // URL TRANSPORT
    // ------------------------------------------------------------

    registerUrlListener() {

        const eventName =
            this.mode === "history"
                ? "popstate"
                : "hashchange";

        window.addEventListener(eventName, this.handleUrlChange);

        this.registerDisposable(
            this.removeUrlListener,
            "RouterBinder URL listener"
        );
    }

    removeUrlListener = () => {

        const eventName =
            this.mode === "history"
                ? "popstate"
                : "hashchange";

        window.removeEventListener(eventName, this.handleUrlChange);
    };

    handleUrlChange = () => {

        const route = this.getRouteFromUrl();

        if (route) {
            this.state.set(route);
        }
    };

    getRouteFromUrl() {

        if (this.mode === "history") {
            const parts = window.location.pathname.split("/");
            return parts.pop() || this.defaultRoute;
        }

        return window.location.hash.replace(/^#/, "") || this.defaultRoute;
    }

    /**
     * @param {string} route
     */
    setRouteToUrl(route) {

        if (this.mode === "history") {

            const parts = window.location.pathname.split("/");
            parts[parts.length - 1] = route;
            const next = parts.join("/");

            if (window.location.pathname !== next) {
                window.history.pushState({}, "", next);
            }

            return;
        }

        if (window.location.hash.replace(/^#/, "") !== route) {
            window.location.hash = route;
        }
    }

    // ------------------------------------------------------------
    // STATE HANDLING
    // ------------------------------------------------------------

    subscribeToState() {

        this.unsubscribeState =
            this.state.subscribe(this.handleStateChange);

        this.registerDisposable(
            this.unsubscribeState,
            "RouterBinder state subscription"
        );
    }

    handleStateChange = (/** @type {{ value: string; }} */ notification) => {

        const route =
            notification?.value ?? this.state.get();

        if (typeof route !== "string") {
            return;
        }

        this.setRouteToUrl(route);
        this.mountRoute(route);
    };

    syncInitialRoute() {

        const route = this.getRouteFromUrl();

        if (route) {
            this.state.set(route);
        }
    }

    // ------------------------------------------------------------
    // STRUCTURAL PROJECTION
    // ------------------------------------------------------------

    /**
     * @param {string} route
     */
    mountRoute(route) {

        const tag =
            this.routeMap[route] ||
            this.routeMap[route] ||
            this.routeMap[this.defaultRoute];

        if (!tag) {
            return;
        }

        this.containerElement.innerHTML = "";
        this.containerElement.appendChild(
            document.createElement(tag)
        );
    }
}
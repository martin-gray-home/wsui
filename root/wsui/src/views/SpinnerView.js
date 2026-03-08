import * as wsui from "wsui";
import { DataValue } from "wsui";
import { Checkpoint } from "../core/Checkpoint.js";
import {DataNotification} from "../data/DataNofication.js";

export class SpinnerView extends wsui.ViewElement {

    constructor() {
        super();

        this.spinnerState = new DataValue("idle");

        this.spinnerElement = null;
        this.unsubscribe = null;

        this.activeClass = "wsui-spinner-active";
        this.inactiveClass = "wsui-spinner-inactive";
    }

    template() {
        return `
            <style>
                @keyframes wsui-spin {
                    to { transform: rotate(360deg); }
                }

                .wsui-spinner {
                    width: 2em;
                    height: 2em;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    color: currentColor;
                }

                .wsui-spinner circle {
                    transform-origin: 50% 50%;
                }

                .wsui-spinner-active circle {
                    animation: wsui-spin 1s linear infinite;
                }

                .wsui-spinner-inactive circle {
                    animation: none;
                    visibility: hidden;
                }
            </style>

            <svg
                name="spinner"
                class="wsui-spinner wsui-spinner-inactive"
                viewBox="0 0 800 800"
                xmlns="http://www.w3.org/2000/svg">

                <circle
                    cx="400"
                    cy="400"
                    r="200"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="50"
                    stroke-dasharray="700 1400"
                    stroke-linecap="round" />
            </svg>
        `;
    }

    onBind() {
        const root = this.htmlElement;

        this.spinnerElement = root.querySelector(`[name="spinner"]`);

        Checkpoint.invariant(
            this.spinnerElement,
            "SpinnerView could not find spinner element"
        );

        this.spinnerState.subscribe((dataNotification) => this.onDataNotification(dataNotification));

        this.onDataNotification(new DataNotification({
            dataValue: this.spinnerState,
            from: this.spinnerState,
            changeType: "initialization"
        }))
    }

    onDataNotification(dataNotification) {
        const dataValue = dataNotification.dataValue?.get();

        const isActive = !dataValue || (dataValue.status !== "idle");

        this.spinnerElement.classList.toggle(this.activeClass, isActive);
        this.spinnerElement.classList.toggle(this.inactiveClass, !isActive);
    }

    onUnbind() {
        if (this.unsubscribe) {
            this.unsubscribe();
            this.unsubscribe = null;
        }

        this.spinnerElement = null;
    }
}

wsui.ViewRegistry.register(
    "wsui:Spinner",
    SpinnerView,
    import.meta.url
);

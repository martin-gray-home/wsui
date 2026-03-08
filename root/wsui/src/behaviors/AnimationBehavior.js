// wsui/src/behaviors/AnimationBehavior.js
// (Full file replacement)

import { ViewBinder } from "../view/ViewBinder.js";
import { Checkpoint } from "../core/Checkpoint.js";
import { DataNotification } from "../data/DataNofication.js";

/**
 * AnimationBehavior
 *
 * Declarative animation binder.
 */
export class AnimationBehavior extends ViewBinder {

    constructor(domView) {
        super(domView);

        this.htmlElement = null;

        this.frames = [];
        this.intervalMs = 100;
        this.clearOnStop = true;

        this.activeWhen = null;
        this.isActive = false;

        this.timer = null;
        this.frameIndex = 0;
    }

    // ------------------------------------------------------------------
    // BIND
    // ------------------------------------------------------------------
    onBind() {
        const {
            htmlElement,
            dataSource,
            activeWhen,
            frames,
            intervalMs = 100,
            clearOnStop = true
        } = this.bindSettings ?? {};

        Checkpoint.invariant(
            typeof htmlElement === "string",
            "AnimationBehavior requires htmlElement (string)"
        );

        Checkpoint.invariant(
            dataSource,
            "AnimationBehavior requires dataSource"
        );

        Checkpoint.invariant(
            typeof activeWhen === "function",
            "AnimationBehavior requires activeWhen function"
        );

        Checkpoint.invariant(
            Array.isArray(frames) && frames.length > 0,
            "AnimationBehavior requires non-empty frames array"
        );

        const root = this.domView.htmlElement;

        this.htmlElement = root.querySelector(
            `[name="${htmlElement}"]`
        );

        Checkpoint.invariant(
            this.htmlElement,
            `AnimationBehavior could not find element '${htmlElement}'`
        );

        this.frames = frames;
        this.intervalMs = intervalMs;
        this.clearOnStop = clearOnStop;
        this.activeWhen = activeWhen;

        // --------------------------------------------------------------
        // Subscribe to state changes (DISPOSABLE)
        // --------------------------------------------------------------
        const subscription = dataSource.subscribe(
            (dataNotification) => this.updateActiveState(dataNotification)
        );

        this.registerDisposable(
            subscription,
            {
                type: "DataSource.subscribe",
                target: htmlElement,
                purpose: "Animation active state"
            }
        );

        // --------------------------------------------------------------
        // Initialise immediately
        // --------------------------------------------------------------
        this.updateActiveState(
            new DataNotification({
                dataValue: this.bindSettings.from,
                from: this.bindSettings.from,
                changeType: "initialize"
            })
        );
    }

    // ------------------------------------------------------------------
    // UNBIND
    // ------------------------------------------------------------------
    onUnbind() {
        // Defensive: stop animation if still running
        this.stopAnimation();

        // Clear references
        this.htmlElement = null;
        this.frames = [];
        this.activeWhen = null;
        this.isActive = false;
    }

    // ------------------------------------------------------------------
    // INTERNAL
    // ------------------------------------------------------------------
    updateActiveState(dataNotification) {
        let shouldBeActive = false;

        try {
            shouldBeActive = Boolean(
                this.activeWhen(dataNotification.dataValue.get())
            );
        } catch {
            shouldBeActive = false;
        }

        if (shouldBeActive === this.isActive) {
            return;
        }

        this.isActive = shouldBeActive;

        if (this.isActive) {
            this.startAnimation();
        } else {
            this.stopAnimation();
        }
    }

    startAnimation() {
        if (this.timer) {
            return;
        }

        this.frameIndex = 0;
        this.renderFrame();

        this.timer = setInterval(() => {
            this.frameIndex = (this.frameIndex + 1) % this.frames.length;
            this.renderFrame();
        }, this.intervalMs);

        // Register timer as disposable
        this.registerDisposable(
            {
                dispose: () => {
                    if (this.timer) {
                        clearInterval(this.timer);
                        this.timer = null;
                    }
                }
            },
            {
                type: "Timer",
                purpose: "Animation interval"
            }
        );
    }

    stopAnimation() {
        if (!this.timer) {
            return;
        }

        clearInterval(this.timer);
        this.timer = null;

        if (this.clearOnStop && this.htmlElement) {
            this.htmlElement.innerHTML = "";
        }
    }

    renderFrame() {
        if (!this.htmlElement) {
            return;
        }

        const frame = this.frames[this.frameIndex];

        if (typeof frame === "string") {
            this.htmlElement.innerHTML = frame;
            return;
        }

        if (frame instanceof HTMLElement) {
            this.htmlElement.replaceChildren(frame.cloneNode(true));
        }
    }
}

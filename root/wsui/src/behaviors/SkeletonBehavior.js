import { ViewBinder } from "../view/ViewBinder.js";
import { Checkpoint } from "../core/Checkpoint.js";

export class SkeletonBehavior extends ViewBinder {

    static injectedStyleBlocks = new Set();

    static {
        this.injectStyles(`
            .wsui-skeleton {
                pointer-events: none;
                user-select: none;
            }

            .wsui-skeleton * {
                color: transparent !important;
                background-color: #e0e0e0;
                border-radius: 0.25rem;
                animation: wsui-skeleton-pulse 1.5s ease-in-out infinite;
            }

            @keyframes wsui-skeleton-pulse {
                0%   { opacity: 1; }
                50%  { opacity: 0.4; }
                100% { opacity: 1; }
            }
        `);
    }

    constructor(view) {
        super(view);

        this.scopeElement = null;
    }

    // ------------------------------------------------------------------
    // BIND
    // ------------------------------------------------------------------

    onBind() {
        Checkpoint.invariant(this.bindSettings.from, "SkeletonBehavior requires 'from'");
        Checkpoint.invariant(this.bindSettings.on, "SkeletonBehavior requires 'on'");

        const root = this.domView.htmlElement;

        this.scopeElement = root.querySelector(
            `[name="${this.bindSettings.on}"]`
        );

        Checkpoint.invariant(
            this.scopeElement,
            `SkeletonBehavior element not found: ${this.bindSettings.on}`
        );

        const listener = (notification) => {
            const isLoading = Boolean(notification.dataValue.get());
            this.applySkeletonState(isLoading);
        };

        const subscription = this.bindSettings.from.subscribe(listener);

        this.registerDisposable(
            subscription,
            {
                type: "DataSource.subscription",
                purpose: "Skeleton loading state"
            }
        );

        // Initial state
        this.applySkeletonState(Boolean(this.bindSettings.from.get()));
    }

    // ------------------------------------------------------------------
    // INTERNAL
    // ------------------------------------------------------------------

    applySkeletonState(isLoading) {
        if (!this.scopeElement) {
            return;
        }

        this.scopeElement.classList.toggle("wsui-skeleton", isLoading);
        this.scopeElement.setAttribute("aria-busy", String(isLoading));
    }

    // ------------------------------------------------------------------
    // UNBIND
    // ------------------------------------------------------------------

    onUnbind() {
        if (this.scopeElement) {
            this.scopeElement.classList.remove("wsui-skeleton");
            this.scopeElement.removeAttribute("aria-busy");
        }

        this.scopeElement = null;
    }
}

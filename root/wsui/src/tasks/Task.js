// wsui/src/tasks/Task.js

import { Bindable } from "../core/Bindable.js";
import { Checkpoint } from "../core/Checkpoint.js";

/**
 * Task
 *
 * Minimal cancellable async primitive for WSUI.
 *
 * Core contract:
 * - state/result/error are stored in a Bindable
 * - cancellation prevents stale commits
 * - value propagation is deterministic
 */
export class Task {

    // -------------------------------------------------------------
    // STATES
    // -------------------------------------------------------------

    static State = {
        IDLE:      "idle",
        RUNNING:   "running",
        SUCCESS:   "success",
        ERROR:     "error",
        CANCELLED: "cancelled"
    };

    // -------------------------------------------------------------
    // POLICIES
    // -------------------------------------------------------------

    static Policy = {
        PARALLEL:        "parallel",
        CANCEL_PREVIOUS: "cancelPrevious",
        WAIT_PREVIOUS:   "waitPrevious",
        DROP_IF_RUNNING: "dropIfRunning"
    };

    // -------------------------------------------------------------
    // CONSTRUCTION
    // -------------------------------------------------------------

    /** @type {function}*/
    executor;

    /** @type {Bindable<string>}*/
    state;

    /** @type {Bindable<any>}*/
    result;

    /** @type {Bindable<any>}*/
    error;

    /** @type {number}*/
    currentRunId;

    /** @type {AbortController | undefined}*/
    currentAbortController;

    /** @type {Promise<any> | undefined}*/
    runningPromise;

    /**
     * @param {function} executor
     */
    constructor(executor) {
        Checkpoint.invariant(
            typeof executor === "function",
            "Task requires an executor function"
        );

        this.executor = executor;

        // Observable lifecycle
        this.state  = new Bindable(Task.State.IDLE);
        this.result = new Bindable(undefined);
        this.error  = new Bindable(undefined);

        // Internal execution tracking
        this.currentRunId = 0;
    }

    // -------------------------------------------------------------
    // STATUS
    // -------------------------------------------------------------

    isRunning() {
        return this.state.get() === Task.State.RUNNING;
    }

    // -------------------------------------------------------------
    // CANCEL
    // -------------------------------------------------------------

    cancel() {
        if (!this.currentAbortController) {
            return;
        }

        this.currentAbortController.abort();
        this.currentAbortController = undefined;

        this.state.set(Task.State.CANCELLED);
    }

    // -------------------------------------------------------------
    // RUN
    // -------------------------------------------------------------

    /**
     * @typedef {object} TaskRunOptions
     * @property {string} [policy]
     * @property {number} [delayMs]
     *
     * @param {TaskRunOptions} options
     * @returns {Promise<undefined|*>}
     */
    async run(options = {}) {

        const policy =
            options.policy ?? Task.Policy.CANCEL_PREVIOUS;

        const delayMs =
            options.delayMs ?? 0;

        // ---------------- POLICY HANDLING ----------------

        if (policy === Task.Policy.DROP_IF_RUNNING && this.isRunning()) {
            return;
        }

        if (policy === Task.Policy.WAIT_PREVIOUS && this.runningPromise) {
            await this.runningPromise;
        }

        if (policy === Task.Policy.CANCEL_PREVIOUS) {
            this.cancel();
        }

        // ---------------- NEW RUN ----------------

        const runId = ++this.currentRunId;

        const abortController = new AbortController();
        this.currentAbortController = abortController;

        this.state.set(Task.State.RUNNING);
        this.error.set(undefined);

        const promise =
            this.executeInternal(
                runId,
                abortController.signal,
                delayMs
            );

        this.runningPromise = promise;

        return promise;
    }

    // -------------------------------------------------------------
    // INTERNAL EXECUTION
    // -------------------------------------------------------------

    /**
     * Abort-aware delay helper.
     *
     * @param {number} ms
     * @param {AbortSignal} signal
     * @returns {Promise<void>}
     */
    waitWithAbort(ms, signal) {

        if (!ms || ms <= 0) {
            return Promise.resolve();
        }

        return new Promise((resolve, reject) => {

            const timer = setTimeout(resolve, ms);

            if (signal && typeof signal === "object" && "aborted" in signal) {

                if (signal.aborted) {
                    clearTimeout(timer);
                    reject(new Error("Task aborted before delay"));
                    return;
                }

                signal.addEventListener("abort", () => {
                    clearTimeout(timer);
                    reject(new Error("Task aborted during delay"));
                }, { once: true });
            }
        });
    }

    /**
     * @param {number} runId
     * @param {AbortSignal} signal
     * @param {number} delayMs
     * @returns {Promise<*>}
     */
    async executeInternal(runId, signal, delayMs) {

        try {
            // ---------------- DELAY (NEW) ----------------

            Checkpoint.lifecycle("Waiting for task: ", this)

            if (delayMs > 0) {
                await this.waitWithAbort(delayMs, signal);
            }

            // ---------------- EXECUTOR ----------------

            Checkpoint.lifecycle("Executing task: ", this)


            const value = await this.executor({ signal });

            if (runId !== this.currentRunId) {
                Checkpoint.lifecycle("Exiting task run:", this);
                return;
            }

            if (signal.aborted) {
                Checkpoint.lifecycle("Task aborted:", this);
                this.state.set(Task.State.CANCELLED);
                return;
            }

            this.result.set(value);
            this.state.set(Task.State.SUCCESS);

            return value;

        } catch (error) {
            if (runId !== this.currentRunId) {
                return;
            }

            if (signal.aborted) {
                Checkpoint.lifecycle("Task aborted:", this);
                this.state.set(Task.State.CANCELLED);
                return;
            }

            this.error.set(error);
            this.state.set(Task.State.ERROR);

            Checkpoint.absorb("Task error:", error);

            throw error;

        } finally {

            if (runId === this.currentRunId) {
                this.currentAbortController = undefined;
                this.runningPromise = undefined;
            }
        }
    }

    /**
     *
     * @param {Task} nextTask
     * @param {object} options
     * @returns {Promise<Awaited<unknown>>}
     */
    thenRun(nextTask, options) {

        const base = this.runningPromise ?? Promise.resolve();

        const chained = base
            .catch(() => undefined)   // allow chain after error
            .then(() => nextTask.run(options));

        this.runningPromise = chained;

        return chained;
    }

}

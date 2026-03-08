// wsui/index.d.ts
// Type overlay for WSUI (runtime remains plain JS)
//
// This file enables:
// - TypeScript static checking (noEmit)
// - IntelliSense in editors
// - Safer refactors without a compile step

// -------------------------------------------------------------
// MODULE ROOT
// -------------------------------------------------------------

export const moduleRoot: string;

// -------------------------------------------------------------
// CORE
// -------------------------------------------------------------

export class Bindable<T> {
    constructor(value: T);

    get(): T;
    set(value: T): void;

    /**
     * Subscribe to changes.
     * Handler receives the new value.
     */
    subscribe(handler: (value: T) => void): void;
}

export class CallSite {}

export class Checkpoint {
    static invariant(condition: any, message: string): void;
    static throw(message: string): never;
    static absorb(error: unknown): void;
}

export class Logger {}

export class Singleton {}

// -------------------------------------------------------------
// CONNECTORS (minimal typing)
// -------------------------------------------------------------

export abstract class Connector<T> {
    abstract read(): T;
    abstract write(value: T): void;
}

export class ConnectorFactory {}

export class ConnectorForBindable<T> extends Connector<T> {
    constructor(bindable: Bindable<T>);
}

export class ConnectorForElement extends Connector<any> {}

// -------------------------------------------------------------
// VIEW
// -------------------------------------------------------------

export class ViewElement extends HTMLElement {
    constructor();

    /**
     * Template HTML string.
     */
    template(): string;

    /**
     * Called once after construction (async allowed).
     */
    onInit?(): Promise<void>;

    /**
     * Called when bindings should be established.
     */
    onBind?(): void;

    /**
     * Binder usage entry point.
     */
    use<T>(binderClass: new () => T): T;

    /**
     * View identity.
     */
    readonly viewId: string;

    /**
     * Module root URL.
     */
    readonly moduleRoot: string;
}

export class ViewBinder {
    bind(settings: any, context?: any): this;
    unbind(): this;
}
export class ViewCleanup {}

export class ViewRegistry {
    static register(
        viewId: string,
        viewClass: any,
        moduleUrl: string
    ): void;
}

// -------------------------------------------------------------
// TASKS
// -------------------------------------------------------------

export type TaskState =
    | "idle"
    | "running"
    | "success"
    | "error"
    | "cancelled";

export type TaskPolicy =
    | "parallel"
    | "cancelPrevious"
    | "waitPrevious"
    | "dropIfRunning";

export interface TaskRunOptions {
    policy?: TaskPolicy;
    delayMs?: number;
}

export class Task<T> {
    constructor(
        executor: (args: { signal: AbortSignal }) => Promise<T>
    );

    readonly state: Bindable<TaskState>;
    readonly result: Bindable<T | undefined>;
    readonly error: Bindable<any>;

    run(options?: TaskRunOptions): Promise<T>;
    cancel(): void;

    isRunning(): boolean;

    static readonly Policy: {
        readonly PARALLEL: "parallel";
        readonly CANCEL_PREVIOUS: "cancelPrevious";
        readonly WAIT_PREVIOUS: "waitPrevious";
        readonly DROP_IF_RUNNING: "dropIfRunning";
    };
}

// -------------------------------------------------------------
// BINDERS
// -------------------------------------------------------------

export interface ScalarBinderOptions<T> {
    from: Bindable<T>;
    into?: string | function;
    mapping?: (value: T) => any;
    mappings?: Record<string, (value: T, context: any = {}) => any>;
}

export class ScalarBinder {
    bind<T>(options: ScalarBinderOptions<T>): void;
}

export interface EventBinderOptions<T> {
    event: string;
    from: string;

    /**
     * WSUI EventBinder contract:
     * - value is always connector.read()
     * - context.event is the DOM event
     */
    into: (value: T, context: EventContext) => void;
}

export interface EventContext {
    event: Event;

    /**
     * Present for row-scoped events inside CollectionBinder.
     */
    key?: string;

    /**
     * Row value if applicable.
     */
    rowValue?: any;
}

export class EventBinder {
    bind<T>(options: EventBinderOptions<T>): void;
}

export interface CollectionBinderOptions<T> {
    from: Bindable<Map<string, T> | T[]>;
    into: string | function;

    /**
     * Optional projection triggers.
     */
    trigger?: Bindable<any>;

    /**
     * Optional filter function.
     */
    filter?: (value: T, context: any) => boolean;

    /**
     * Optional sort comparator.
     */
    sort?: (left: T, right: T) => number;

    mappings?: Record<string, (value: T, context: any) => any>;
}

export class CollectionBinder {
    bind<T>(options: CollectionBinderOptions<T>): void;
}

export class RowProjector {}

// -------------------------------------------------------------
// BINDERS (continued)
// -------------------------------------------------------------

export class RouterBinder extends ViewBinder {}
export class InputBinder extends ViewBinder {}
export class Cast {
    static as<T>(value: any, predicate?: (value: any) => boolean, message?: string): T;
}

// -------------------------------------------------------------
// API
// -------------------------------------------------------------

export class OpenApiOperationProvider {
    constructor(specification: OpenApiSpecification, operationId: string);

    readonly result: Bindable<any>;
    readonly error: Bindable<any>;

    execute(
        parameters?: Record<string, unknown>,
        signal?: AbortSignal
    ): Promise<any>;

    static createOpenApiProvider(
        specification: OpenApiSpecification,
        operationId: string
    ): OpenApiOperationProvider;
}

export class OpenApiSpecification {
    constructor();

    loadSpecification(
        path: URL,
        apiRootUrl: URL
    ): Promise<OpenApiSpecification>;

    execute(
        operationId: string,
        parameters?: Record<string, unknown>,
        signal?: AbortSignal
    ): Promise<unknown>;

    registerPayloadParser(parser: any): void;
}

export interface CsvParserOptions {
    autoType?: boolean;
}

export class CsvPayloadParser {
    constructor(options?: CsvParserOptions);
    supports(contentType: string): boolean;
    parse(response: Response): Promise<Record<string, unknown>[]>;
}
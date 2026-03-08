// wsui/index.js
// Every WSUI Module must export module root for loader to work
export const moduleRoot = new URL("./", import.meta.url).href;
console.info(`moduleRoot ${moduleRoot}`)


// CORE
export { Cast } from "./src/core/Cast.js";
export { Bindable } from "./src/core/Bindable.js";
export { CallSite } from "./src/core/CallSite.js";
export { Checkpoint } from "./src/core/Checkpoint.js";
export { Logger } from "./src/core/Logger.js";
export { Singleton } from "./src/core/Singleton.js";

export { Connector } from "./src/core/Connector.js";
export { ConnectorFactory } from "./src/core/ConnectorFactory.js";
export { ConnectorForBindable } from "./src/core/ConnectorForBindable.js";
export { ConnectorForElement } from "./src/core/ConnectorForElement.js";


// VIEW

export { ViewBinder } from "./src/view/ViewBinder.js";
export { ViewElement } from "./src/view/ViewElement.js";
export { ViewCleanup } from "./src/view/ViewCleanup.js";
export { ViewRegistry } from "./src/view/ViewRegistry.js";


// BINDERS
export { RowProjector } from "./src/binders/RowProjector.js";
export { EventBinder } from "./src/binders/EventBinder.js";
export { ScalarBinder } from "./src/binders/ScalarBinder.js";
export { CollectionBinder } from "./src/binders/CollectionBinder.js";
export { RouterBinder } from "./src/binders/RouterBinder.js";
export { InputBinder } from "./src/binders/InputBinder.js";

// API
export { OpenApiOperationProvider } from "./src/api/OpenApiOperationProvider.js";
export { OpenApiSpecification } from "./src/api/OpenApiSpecification.js";
export { CsvPayloadParser } from "./src/api/CsvPayloadParser.js";

// Tasks
export { Task } from "./src/tasks/Task.js";






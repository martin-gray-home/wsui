export const moduleRoot = new URL("./", import.meta.url).href;
console.info(`moduleRoot ${moduleRoot}`)

// Importing registers views via ViewRegistry.register(...) side effects.
import "./CoreBinderTestView.js"
import "./LifecycleNestedView.js"
import "./LifecycleTestView.js"
import "./TodoView.js"
import "./ShoppingListView.js"
import "./FieldChooserView.js"
import "./LocationView.js"

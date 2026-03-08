export const moduleRoot = new URL("./", import.meta.url).href;
console.info(`moduleRoot ${moduleRoot}`)

// Importing registers views via ViewRegistry.register(...) side effects.
import "./src/AboutView.js"
import "./src/ContactView.js"
import "./src/HomeView.js"
import "./src/MembersView.js"
import "./src/ResultsView.js"
import "./src/RankingsView.js"
import "./src/SessionsView.js"
import "./src/BadmintonMainView.js"

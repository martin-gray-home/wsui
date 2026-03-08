# WSUI Development Guidelines
Enterprise Engineering Standard

This document is mainly aimed to provide context for agents to generate human-readable code.

This defines the mandatory engineering rules for all WSUI framework modules, behaviors, data sources, and consumer applications.  
Each rule includes a motivation explaining its purpose, ensuring teams understand not only *what* to do, but *why* the rule is essential for system clarity, maintainability, and operational stability.

---

# 1. Architectural Rules

## 1.1 All implementation must exist inside classes
**Rule:** No free functions, no unscoped utilities, and no top-level logic.  
All executable behavior must live within class methods.

**Motivation:**  
Class-based structure provides encapsulation, predictable initialization, clear extension points, and uniform lifecycle control.  
Free functions create fragmentation, impede discoverability, and complicate dependency injection.

---

## 1.2 No global namespace pollution
**Rule:** Do not define global functions, shared mutable singletons, or module-level global state.

**Motivation:**  
Global state creates hidden coupling across teams, hinders testing, and leads to unpredictable side effects during long-lived sessions.  
WSUI enforces isolation and reproducibility across views and behaviors.

---

## 1.3 Consumers must import WSUI only via namespace imports
**Rule:**
```
import * as wsui from "wsui";
```
is the only permitted form of WSUI consumption.

**Motivation:**  
Namespace imports centralize the public API surface, simplify versioning, preserve abstraction boundaries, and ensure the framework can evolve internally without breaking consumers.  
Deep-file imports bypass these safeguards and lead to tight coupling.

---

## 1.4 All WSUI types must be referenced using namespace form
**Rule:**
```
wsui.View  
wsui.ApiDataSource  
wsui.ListBehavior  
```

**Motivation:**  
This ensures transparency, consistent coding style, and instant recognizability of WSUI-provided constructs across teams and repositories.

---

## 1.5 Filenames must match class names exactly
**Rule:**  
`ApiDataSource.js → class ApiDataSource`

**Motivation:**  
Clear alignment between file and class names improves onboarding, supports tooling, and prevents confusion in multi-repository deployments.

---

## 1.6 Strict CamelCase for all names
**Rule:** No snake_case, kebab-case, or alternative naming styles.

**Motivation:**  
Consistency reduces cognitive load across large teams and minimizes naming-based ambiguity.

---

## 1.7 Never shorten names
**Rule:** Use complete, descriptive words.  
Examples:
- `source` not `src`
- `utility` not `util`
- `elementName` not `el`

**Motivation:**  
Abbreviations degrade readability, hinder debugging, and create tribal knowledge that impedes cross-team alignment.

---

## 1.8 Never use single-letter variable names
**Rule:** Variables must always have meaningful names.

**Motivation:**  
Short identifiers hide intent and harm maintainability, especially in enterprise environments where code ownership changes frequently.

---

## 1.9 Never use underscores for methods or variables
**Rule:** No `_privateFields` or underscores-as-privacy markers.

**Motivation:**  
WSUI philosophy rejects hidden state.  
Underscores imply barriers that contradict our transparency model and cause inconsistent extension patterns across teams.

---

## 1.10 All members are public
**Rule:** No `#privateFields`, no implicit privatization, no accessibility modifiers.

**Motivation:**  
WSUI is designed for visibility, extensibility, and runtime inspection.  
Hidden members limit debugging, make behaviors harder to compose, and undermine framework simplicity.

---

## 1.11 Constructors should avoid accepting parameters
**Rule:** Constructors initialize default state only.  
All configuration must be performed via explicit setter methods.

**Motivation:**  
Predictable instantiation enables consistent lifecycle management and enhances clarity around when and how configuration occurs.

---

# 2. View + Behavior Contract

## 2.1 Views define structure and data only
**Rule:** Views must not mutate the DOM, attach event listeners, or perform layout logic.

**Motivation:**  
Views represent declarative structure.  
All interactive or stateful presentation logic belongs in Behaviors to ensure portability, consistency, and isolation.

---

## 2.2 Behaviors own all DOM mutation
**Rule:** Only Behaviors may update text, apply classes, bind events, animate, or modify layout.

**Motivation:**  
Centralizing DOM mutation in Behaviors ensures predictable teardown, stable lifecycle ordering, easier testing, and reduced duplication across features.

---

## 2.3 Behavior lifecycle must be deterministic
**Rule:** All effects occur inside `.bind()`.  
All cleanup must be registered via `registerCleanup()`.

**Motivation:**  
Deterministic behavior eliminates race conditions, ensures predictable mounting/unmounting, and prevents memory leaks in long-running applications.

---

## 2.4 Behaviors must resolve DOM elements exclusively by name
**Rule:** Behaviors should be the only actors that access the Browser DOM elements directly:
Typically they will access by element name
```
 view.root.querySelector(`[name="${elementName}"]`);
```
Selectors, traversal, or ID lookups are not allowed.

**Motivation:**  
Name-based resolution ensures portability, prevents DOM leakage, and guarantees stable cross-team usage patterns regardless of structural changes.

---

## 2.5 DataSources must not interact with the DOM
**Rule:** DataSources perform data retrieval and transformation only.

**Motivation:**  
Separating data from presentation prevents circular dependencies, simplifies testability, and avoids unpredictable behavior in hybrid deployments.

---

# 3. Data + API System Rules

## 3.1 ApiDataSource must extend DataSource
**Motivation:**  
This ensures consistency across data providers, enables generic binding behaviors, and maintains uniform semantics for fetch, refresh, and update operations.

---

## 3.2 ApiTransport is the standard outbound request mechanism
**Motivation:**  
Abstracting the transit layer permits diagnostics, mocking, offline operation, and policy enforcement without modifying core logic.

---

## 3.3 ApiResponder is the standard mock mechanism
**Motivation:**  
ApiResponder provides deterministic data for development, testing, and offline modes without altering business logic or application architecture.

---

## 3.4 All API classes must expose their state openly
**Motivation:**  
Open state enables introspection, debugging, logging, specialized tools, and runtime adaptation without breaking access boundaries.

---

## 3.5 ApiBehavior provides declarative API → UI binding
**Motivation:**  
Declarative patterns reduce boilerplate, eliminate repeated wiring logic, and ensure consistency in how UI components communicate with data layers.

---

# 4. Coding Principles

## 4.1 SOLID
**Motivation:**  
WSUI must support long-term evolution across many teams.  
SOLID ensures components remain testable, interchangeable, and extendable.

---

## 4.2 DRY
**Motivation:**  
Duplicated logic multiplies maintenance cost and increases defect probability across units and teams.

---

## 4.3 KISS
**Motivation:**  
Enterprise systems remain manageable only when code is explicit, minimal, and predictable.  
Simplicity is a deliberate engineering requirement.

---

# 5. Code Smells to Avoid

## 5.1 Cyclomatic complexity
**Motivation:**  
Complex functions lead to untestable logic, hidden side effects, and inconsistent understanding among developers.

---

## 5.2 Comments inside or around functions
**Motivation:**  
Comments often indicate poor naming or unclear responsibilities.  
In WSUI, names must carry the full semantic load; comments become noise and an indicator of structural issues.

---

## 5.3 Implicit or surprising behavior
**Motivation:**  
Hidden side effects or “magic” create unpredictable systems that fail under integration, scaling, or multi-team modification.

---

## 5.4 Ambiguous or shortened names
**Motivation:**  
Enterprise code is read far more often than it is written.  
Clarity reduces onboarding time, reduces misinterpretation, and minimizes rework.

---

## 5.5 Non-deterministic behavior
**Motivation:**  
WSUI relies on consistent lifecycle orderings.  
Non-determinism breaks debugging, automation, and behavior composition.

---

# 6. Import Map + Namespace Rules

## 6.1 All WSUI consumption must use namespace imports
**Motivation:**  
This ensures stable abstraction boundaries, simplifies API surface governance, and prevents unintentional reliance on internal modules.

---

## 6.2 WSUI’s `index.js` must re-export the entire public API
**Motivation:**  
One authoritative API surface avoids consumer inconsistency and supports tooling, documentation, and versioning.

---

## 6.3 Deployment bundling may only change the import map
**Motivation:**  
WSUI must remain build-agnostic.  
The framework should not depend on bundlers or custom build processes.

---

## 6.4 WSUI must remain ES-module native
**Motivation:**  
Native modules ensure longevity, browser compatibility, and reduced operational complexity across platforms.

---

# 7. Naming Rules

## 7.1 Names must be explicit, descriptive, and enterprise-grade
**Motivation:**  
Long, descriptive names ensure clarity, prevent ambiguity, and eliminate the need for comments.

---

## 7.2 No abbreviations
**Motivation:**  
Abbreviations weaken readability and create inconsistent naming patterns that degrade maintainability.

---

## 7.3 Every identifier must clearly express its purpose
**Motivation:**  
Clear identifiers reduce onboarding time, prevent misunderstandings, and enable safe modification of shared codebases.

---

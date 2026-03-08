
# What HTML Lacks

- Application State 
  -  Cant scale with just state in page elements

- Data flow support
  - Without support for   

- Composition with boundaries
  - 

- Lifecycle model

- Timing and con

# WSUI Features

# Data flow support

# Tasks and scheduling

# HTML Binding

# Component and apram

1) What the papers actually claim, and what that implies for WSUI
   A. UI code becomes fragile because state + events + rendering are not coherently modeled

Cognitect’s “Restate Your UI” frames typical UI implementations as an unstable mix of event handlers, rendering functions, and application state, which tends to evolve “haphazardly” into code that is “fragile, hard to understand, and even harder to maintain.” Their prescription is to make the behavioral state-space explicit (state machines/statecharts), so valid transitions and states are modeled intentionally rather than implicitly in scattered conditionals.
Cognitect.com

Implication for WSUI: You are targeting the right problem when you make state carriers explicit (DataValue/DataCollection), and when you move temporal complexity into a named mechanism (your cancelable/schedulable Actions). What WSUI still needs (if you want to track this paper tightly) is an explicit “state progression” vocabulary for multi-step UI flows (wizard states, async “in-flight”, “failed”, “retrying”, etc.), whether via state machines or a lighter equivalent.

B. Large apps need predictable state mutations across a lifecycle; separation of responsibility is a scalability driver

The ASM review argues that modern apps are dynamic and that application state management is central to consistency, performance, and “user friendliness.” It explicitly ties state management to the application lifecycle (initialization/execution/termination) and predictability of mutations, and it calls out SRP as a principle that supports scalable UI/API structure.
arXiv

Implication for WSUI: WSUI’s “explicit binder objects” + “explicit state carriers” is aligned with the review’s emphasis on predictability and lifecycle. The key risk area is ensuring clear ownership of mutations (who is allowed to update which DataValues, and under what conditions), and ensuring teardown/unbind is deterministic (so lifecycle termination is real, not aspirational).

C. Maintainability at scale is driven as much by “rules and structure” as by features

Malmström’s thesis is essentially about long-lived client-side apps being hard to maintain unless you adopt an organizing framework and—critically—constrain it with rules. It explicitly notes JavaScript’s flexibility as a maintainability hazard and argues that following a defined structure/ruleset helps produce “well structured and long lived” applications.
DIVA Portal

Implication for WSUI: This is directly supportive of your WSUI “Behaviors as constrained patterns” approach. If WSUI documents a small number of blessed patterns (naming, binding conventions, lifecycle rules, where side effects go), it hits the thesis’s main point: scalability comes from enforced structure, not from raw capability.

D. “Framework value” must be balanced against shipped JavaScript cost; progressive enhancement matters

O’Shaughnessy’s “Disappearing Frameworks” argues frameworks became default for complex apps because they help “structure code” and “manage state”, but warns that JavaScript is an expensive asset for interactivity and that we ship too much of it; it highlights compile-time approaches (e.g., Svelte) and the web platform as a framework.
Medium

Vepsäläinen et al.’s academic paper surveys “disappearing frameworks,” emphasizing minimizing shipped JS, leaning on compilation, progressive enhancement, and static output, and framing SPA benefits vs SPA costs.
arXiv

Implication for WSUI: WSUI’s “HTML-first / minimal styling / web-standards” ethos is aligned with this trend, but only if WSUI keeps runtime weight and complexity under control and supports progressive enhancement where feasible. Your “Actions + scheduler” idea helps here because you can centralize and limit runtime churn rather than pushing complexity into pervasive reactive machinery.

2) WSUI features vs issues raised (mapping)

Below I translate the recurring issues from the sources into concrete “does WSUI address this?” checks.

Issue cluster 1 — Explicit state and predictable mutation

Raised by: Cognitect (app state must be tamed), ASM review (predictable mutations)
Cognitect.com
+1

WSUI features: DataValue/DataCollection as explicit state carriers; binder-driven projection into DOM; providers for IO.

Assessment: Strong direction, assuming you keep mutation ownership rules tight.

Issue cluster 2 — Explicit lifecycle (init/bind/unbind/teardown)

Raised by: ASM review (lifecycle), maintainability thesis (structure/rules)
arXiv
+1

WSUI features: DomView lifecycle + explicit .bind() calls (and, ideally, explicit unbind).

Assessment: Good, but lifecycle clarity must be enforced as “non-optional rules,” not conventions.

Issue cluster 3 — UI flow complexity and temporal correctness (in-flight, cancellation, sequencing)

Raised by: Cognitect (state machine framing), disappearing frameworks papers indirectly (avoid expensive runtime churn)
Cognitect.com
+1

WSUI features: your planned cancelable/schedulable Actions with preemptive queues.

Assessment: Very strong fit. This is one of the most “right things” you are targeting.

Issue cluster 4 — Structure and “rules that constrain power”

Raised by: Malmström thesis
DIVA Portal

WSUI features: Behaviors as disciplined wiring patterns; consistent naming; avoidance of hidden magic.

Assessment: On-target, but only if WSUI publishes an explicit “allowed patterns” guide.

Issue cluster 5 — Runtime cost / shipped JS / progressive enhancement

Raised by: O’Shaughnessy + Vepsäläinen et al.
Medium
+1

WSUI features: web-standards-first, minimal styling, no VDOM; potential to keep runtime small.

Assessment: Aligned, but you should measure and treat bundle/runtime budget as a first-class constraint.

3) Table summary: issues vs WSUI features vs gaps
   Issue raised in sources	What the sources say (evidence)	WSUI feature(s) that address it	Coverage	Practical next step
   UI becomes fragile when state/events/rendering are implicit	UI code often evolves into fragile, hard-to-maintain systems; recommends making state-space explicit (state machines).
   Cognitect.com
   DataValue/DataCollection; explicit binders; planned Action scheduling (for time).	Partial → Strong	Add a first-class “UI flow” model: either lightweight state-machine support or a standard pattern for “states + transitions” per view.
   Predictable state mutations across lifecycle	ASM emphasizes lifecycle stages and predictability of mutations for consistency/performance; ties to SRP.
   arXiv
   Explicit state carriers; binders as projection; providers as IO boundary.	Strong	Publish a mutation ownership rule: who updates what, and where side effects live (Actions/Providers only, etc.).
   Maintainability requires structure + constraints	Thesis argues long-lived apps require a framework + rules that constrain use; JS flexibility harms maintainability without rules.
   DIVA Portal
   Behaviors as constrained patterns; explicit .bind(); “no unnecessary changes” ethos.	Strong (if enforced)	Write the WSUI “rules of use”: naming, binding boundaries, teardown rules, where async goes, testing hooks.
   Runtime cost / too much client JS harms UX	Notes JS is an “expensive asset”; argues for compile-time / platform features / smaller shipped JS.
   Medium
   HTML-first approach; no VDOM; minimal styling; ability to keep runtime small.	Partial	Add bundle/runtime budgets and a profiling harness; ensure core primitives don’t require heavy runtime machinery.
   Progressive enhancement & minimal JS delivery trend	Disappearing frameworks aim for minimal/zero JS shipped; rely on compilers and progressive enhancement; SPAs have costs.
   arXiv
   WSUI can align via progressive enhancement-friendly markup and minimal client runtime.	Partial	Decide explicitly: “WSUI supports progressive enhancement to level X” (forms/navigation usable without JS? partial hydration?).
   Bottom line: is WSUI targeting the right things?

Yes—based on these sources, WSUI’s priorities are well aligned with the highest-impact scaling problems:

Explicit state (ASM + Cognitect)
arXiv
+1

Explicit structure and rules (Malmström)
DIVA Portal

Explicit time/cancellation semantics (your Actions direction fits the “UI flow complexity” critique extremely well)
Cognitect.com

Runtime cost awareness (disappearing frameworks trend)
Medium
+1
============================================================

3. WSUI DEVELOPER GUIDE: HOW COMPONENTS WORK INTERNALLY

============================================================

This document is structured so developers can read it and immediately understand WSUI's mental model.

Overview

WSUI is a declarative, DOM-first UI system.
It does not use a virtual DOM, does not rebuild DOM trees, and does not store state inside DOM nodes.

WSUI separates concerns clearly:

Views host behaviours.

Behaviours orchestrate DOM updates.

ObjectBinder performs efficient diffed field updates.

DomBinder guarantees lifecycle correctness.

DomProxy and DomLedger eliminate leaks.

DataValue drives updates.

DomView

The outer runtime shell for a WSUI component.

Responsibilities:

Own the root HTML element for the component

Instantiate behaviours (DomBinders)

Own all DataValues used by the component

Call bind() on behaviours during view activation

Call unbind() during teardown

DomView never touches the DOM directly.

DomBinder (base class of all DOM behaviours)

Every DOM behaviour extends DomBinder.

Responsibilities:

Wrap the view DOM with DomProxy

Manage a DomLedger recording:

event listeners

timers

observers

custom disposers

Provide:

bind() → call onBind() inside try/catch

unbind() → automatically reverse everything in ledger

Guarantee leak-free teardown

DomBinder = the lifecycle engine.

DomProxy

A controlled façade over the DOM.

Responsibilities:

Intercept addEventListener

Intercept timers

Provide safe element lookup (dom.querySelector)

Register teardown handlers into DomLedger

Never throw (errors go to logger)

DomProxy = the DOM access contract.

DomLedger

A passive record of all resources needing cleanup.

Contents:

all event listener records

all timers

all observers

all disposer functions

DomBinder consumes this ledger on unbind().

ObjectBinder

A small, instance-based DOM projection engine.

Responsibilities:

Bind a JS value or object into a root DOM element

Use [name="field"] selectors to find children

Cache all field references

Perform diff-based updates:

only update fields whose values changed

Never subscribe

Never manage lifecycle

Never touch the DOM except scalar/text fields

ObjectBinder = the DOM update engine.

ValueBinder (DomBinder → ObjectBinder integration)

Responsibilities:

Subscribe to a DataValue

Apply a mapping function to the source value

Pass mapped result to ObjectBinder

Handle initial vs incremental updates

Provide a fluent API:

.fromValue(...)
.intoElement(...)
.map(...)
.bind()


ValueBinder = “DataValue → mapped → ObjectBinder → DOM”.

ListBehavior

Responsibilities:

Repeat DOM templates for each item in a collection

Maintain structure: add/remove/reorder rows

Instantiate one ObjectBinder per row

Delegate actual DOM field updates to ObjectBinder

Store each row’s previous mapped object

ListBehavior never touches DOM fields directly.

DataSource / DataValue
DataSource

Abstract: any object that emits values over time.

DataValue

Concrete:

stores a mutable value

supports get/set

notifies subscribers

These power the reactive behaviour of WSUI.

Philosophy Summary

Views own behaviours.

Behaviours own DOM interaction.

ObjectBinder owns projection.

DomBinder owns lifecycle.

DataValue owns state.

Everything is isolated, deterministic, testable, and declarative.
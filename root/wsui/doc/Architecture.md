                                     ┌───────────────────────────────┐
                                     │            DomView             │
                                     │  (view root + behaviour host)  │
                                     └───────────────┬───────────────┘
                                                     │
                                                     │ owns
                                                     ▼
                                     ┌───────────────────────────────┐
                                     │           DomBinder           │
                                     │ (behaviour lifecycle engine)  │
                                     │  - owns DomProxy              │
                                     │  - owns DomLedger             │
                                     │  - manages bind/unbind        │
                                     └───────────────┬───────────────┘
                                 extends             │
                                                     │ for every DOM behaviour
                                                     ▼
            ┌──────────────────────────────┬───────────────────────────────┬──────────────────────────┐
            │         ValueBinder          │          ListBehavior         │       DisplayBehavior    │
            │  (DataValue → DOM via OB)    │  (collection → rows)          │  (simple DOM mapping)    │
            └──────────────┬───────────────┴──────────────┬────────────────┴──────────────┬───────────┘
                           │                                │                                 │
                           │ uses                           │ uses                            │ uses
                           ▼                                ▼                                 ▼
                    ┌──────────────────────────┐     ┌──────────────────────────┐     ┌──────────────────────────┐
                    │       ObjectBinder       │     │       ObjectBinder       │     │       ObjectBinder       │
                    │  (field-level diffing)   │     │  (row-level diffing)     │     │  (simple projection)     │
                    └──────────────┬───────────┘     └──────────────┬───────────┘     └──────────────┬───────────┘
                                   │                                │                                │
                                   ▼                                ▼                                ▼
                            ┌──────────────────────────┐    ┌──────────────────────────┐     ┌──────────────────────────┐
                            │        DOM subtree       │    │       List row DOM       │     │        Any DOM subtree   │
                            └──────────────────────────┘    └──────────────────────────┘     └──────────────────────────┘


DATA LAYER
──────────
┌─────────────────────────┐
│       DataSource        │    (abstract: provides subscribe/unsubscribe)
└───────────┬─────────────┘
│
▼
┌─────────────────────────┐
│       DataValue         │    (concrete: holds a mutable value)
│     get/set/subscribe   │
└─────────────────────────┘


DOM INFRASTRUCTURE LAYER
────────────────────────
┌─────────────────────────┐
│        DomProxy         │  (intercepts DOM operations)
└───────────┬─────────────┘
│
▼
┌─────────────────────────┐
│        DomLedger        │  (records all actions for teardown)
└─────────────────────────┘

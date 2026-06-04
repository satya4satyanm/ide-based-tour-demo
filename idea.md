You are a senior staff software engineer and library architect.

We are building a framework-agnostic JavaScript product tour & demo runtime that works in React, Angular, Vue, Svelte, and vanilla JS via thin adapters.

🔒 NON-NEGOTIABLE CONSTRAINTS

Core must be pure JavaScript / TypeScript

NO React, Angular, Vue, JSX, hooks, Zone.js, or framework imports

Uses only browser APIs (DOM, history, events, timers)

CSS-framework independent

No Tailwind, MUI, Chakra assumptions

Default styles via inline styles + CSS variables

Optional className hooks only

NO AI FEATURES

No caption generation

No LLM calls

Captions are human-written and explicitly approved (HITL)

Deterministic execution

Given the same JSON tour, execution order and timing are identical

This must support recording and CI later

Human-in-the-loop enforcement

Captions must include approved: true

Runtime must refuse to run unapproved captions

🎯 GOAL OF THIS TASK

Scaffold the core runtime with correct architecture, types, and events.

DO NOT implement adapters, recording, or CLI yet.

📁 REQUIRED FILE STRUCTURE (Create Exactly This)
src/core/
├── TourEngine.ts
├── Scheduler.ts
├── EventBus.ts
├── Navigator.ts
├── CaptionManager.ts
├── Highlighter.ts
├── types.ts
└── index.ts

🧠 ARCHITECTURAL RULES
1. Event-Driven Core

Create a typed event bus supporting:

tour:init

tour:start

tour:pause

tour:resume

tour:stop

tour:complete

module:start

module:complete

caption:show

caption:complete

error

Consumers must be able to subscribe/unsubscribe safely.

2. TourEngine (Orchestrator)

Responsibilities:

Validate tour config

Enforce caption approval

Execute modules sequentially

Delegate timing to Scheduler

Emit lifecycle events

Support start(), pause(), resume(), stop()

Tour lifecycle states:

IDLE → INITIALIZED → RUNNING → PAUSED → COMPLETED → STOPPED

3. Scheduler (Timing Authority)

Responsibilities:

Schedule captions deterministically

Support pause/resume

Track elapsed and remaining time

Ensure minimum caption duration

No direct DOM or rendering logic

4. Navigator (Framework-Agnostic Navigation)

Responsibilities:

Navigate using:

history.pushState

location.href fallback

Wait for route readiness via:

selector polling

timeout fallback

5. CaptionManager

Responsibilities:

Validate captions

Manage caption sequence per module

Interface with Scheduler

Emit caption lifecycle events

NO rendering logic

6. Highlighter

Responsibilities:

Highlight DOM elements via overlay

Use absolute positioning

Auto-cleanup on module change

NO styling opinions

📜 TYPES (IMPORTANT – DEFINE IN types.ts)

Define strongly typed interfaces for:

TourConfig
TourModule
Caption
TourState
TourEventMap


Caption must include:

approved: boolean
approvedBy?: string
approvedAt?: string

🧪 QUALITY BAR

TypeScript strict mode compatible

No circular dependencies

Clear JSDoc comments

No stubbed or empty functions

Throw meaningful runtime errors

🚫 DO NOT

Do NOT implement UI rendering

Do NOT add framework adapters

Do NOT add CLI

Do NOT add recording

Do NOT add AI logic

✅ OUTPUT EXPECTATION

Generate production-grade TypeScript code for all files listed.

Each file should:

Compile without errors

Be ready to extend later

Follow clean architecture principles

Start by creating types.ts, then EventBus.ts, then proceed in dependency order.
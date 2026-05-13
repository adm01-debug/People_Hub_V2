# ADR 0001: Feature-Based Project Layout

## Status
Accepted

## Context
The project was growing in complexity, with components, hooks, and logic for different domains (Feedback, Evaluations, OKRs, etc.) being scattered. To improve maintainability and scalability, we needed a clear organizational pattern.

## Decision
We adopted a **Feature-Based Layout**. 

- `src/components/{feature}/`: UI components, local sub-components, and forms specific to a business domain.
- `src/hooks/`: Business logic, data fetching (TanStack Query), and mutations. Domain-specific hooks should follow naming conventions (e.g., `useObjectivesList.ts`).
- `src/pages/`: Route definitions and high-level layout assembly. Pages should be thin, delegating logic to hooks.
- `src/lib/`: Pure utility functions, state machine definitions, and shared helpers (e.g., `okr.ts`, `dates.ts`).

## Consequences
- **Pros**: Easier to locate related code, reduced cognitive load for developers, clear boundaries between domains.
- **Cons**: Slightly deeper directory nesting.

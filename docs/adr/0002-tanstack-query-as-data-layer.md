# ADR 0002: TanStack Query as the Data and State Management Layer

## Status
Accepted

## Context
Handling server state (loading, error, caching, invalidation) manually via `useEffect` and `useState` is error-prone and leads to redundant code.

## Decision
We use **TanStack Query (v5)** as the primary layer for all server communication.

- **Caching**: Global query defaults (5 minutes stale time) are set in `App.tsx`.
- **Invalidation**: Mutations must explicitly invalidate relevant queries to keep the UI in sync (e.g., updating an OKR invalidates `['objectives']`).
- **Separation**: Queries and mutations are wrapped in custom hooks to encapsulate logic and key management.

## Consequences
- **Pros**: Automatic background updates, consistent loading/error states, significant reduction in boilerplate code.
- **Cons**: Learning curve for caching and cache invalidation strategies.

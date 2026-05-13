# ADR 0003: Supabase RPC vs. Direct Table Query

## Status
Accepted

## Context
Choosing between Supabase's direct table access (PostgREST) and SQL functions (RPC) involves trade-offs in security, performance, and complexity.

## Decision
- **Prefer Direct Table Access** for simple CRUD operations where RLS (Row Level Security) policies provide sufficient protection. This keeps code in the frontend closer to the types.
- **Use RPC (Security Definer)** for:
    - Complex calculations or aggregations that are heavy to perform on the client.
    - Security-sensitive actions that require elevated privileges not grantable via RLS (e.g., cross-table validation, audit logging, rate limiting).
    - Preventing RLS recursion in complex relationship checks.
    - Performance-critical queries that benefit from server-side indexing/execution plans.

All SQL functions must set `search_path = public` for security.

## Consequences
- **Pros**: Balanced flexibility and security. Performance optimization where needed.
- **Cons**: Logic is split between the frontend (JS/TS) and the database (SQL).

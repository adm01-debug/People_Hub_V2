import { useContext } from "react";
import {
  LiveAnnouncerContext,
  type AnnounceFn,
  type AnnounceErrorFn,
  type AnnounceSuccessFn,
} from "@/components/a11y/live-announcer-context";

const noop: AnnounceFn = () => {};
const noopError: AnnounceErrorFn = () => {};
const noopSuccess: AnnounceSuccessFn = () => {};

/* ─────────────────────────────────────────────────────────────────────────────
 * LiveAnnouncer contract — quick reference
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * The <LiveAnnouncer/> provider (src/components/a11y/LiveAnnouncer.tsx) renders
 * two portaled aria-live regions on document.body:
 *
 *   - role="status"  aria-live="polite"     ← useAnnounce(msg, "polite")
 *   - role="alert"   aria-live="assertive"  ← useAnnounce(msg, "assertive")
 *                                             useAnnounceError(msg)
 *                                             useAnnounceSuccess(msg, delayMs?)
 *
 * Messages stay in the DOM for ~3s before being cleared, so slower readers
 * (NVDA/JAWS) finish processing the node before it's removed.
 *
 * Hook → channel → delay matrix
 * ──────────────────────────────────────────────────────────────────
 *  Hook                  | Channel    | Default delay | Use for
 * ──────────────────────────────────────────────────────────────────
 *  useAnnounce           | caller's   | 0ms (sync)    | Generic / non-mutation
 *                        | choice     |               | (filters, navigation,
 *                        |            |               | progress milestones).
 *  useAnnounceError      | assertive  | 0ms (sync)    | Any failed mutation /
 *                        |            |               | validation error. Errors
 *                        |            |               | always interrupt SRs.
 *  useAnnounceSuccess    | assertive  | 120ms (opt.)  | Successful mutations
 *                        |            |               | (CRUD on backend).
 * ──────────────────────────────────────────────────────────────────
 *
 * Why 120ms on success? React commits the toast and the live-region update in
 * the same frame; some screen readers (NVDA in particular) collapse rapid
 * mutations to the same node and skip the announcement. The 120ms gap +
 * internal requestAnimationFrame inside the provider guarantees the DOM
 * mutation is observed as a fresh event.
 *
 * All three hooks are SAFE outside <LiveAnnouncer/>: they return no-ops and
 * touch nothing in the DOM. This keeps unit tests and storybook isolated.
 *
 * For the full pattern (message format, when to call, test coverage), see:
 *   docs/a11y-assertive-announces.md
 * ───────────────────────────────────────────────────────────────────────── */

/**
 * useAnnounce — low-level announcement helper.
 *
 * Returns a function to push a message into one of the two live regions:
 *   announce("Filtros aplicados", "polite")
 *   announce("Conexão perdida", "assertive")
 *
 * Default priority is `"polite"`. Prefer the specialized helpers
 * (`useAnnounceSuccess`, `useAnnounceError`) for mutation flows so timing
 * and channel are consistent across the app.
 *
 * Safe outside <LiveAnnouncer/> (returns a no-op).
 */
export function useAnnounce(): AnnounceFn {
  const ctx = useContext(LiveAnnouncerContext);
  return ctx?.announce ?? noop;
}

/**
 * useAnnounceError — assertive announcement for failed actions.
 *
 * - Channel: `role="alert"` (assertive). Interrupts current SR speech.
 * - Delay:   **none** (fires synchronously). Errors are highest priority.
 * - Use for: any branch where a Supabase/API call returns `error`, or any
 *   client-side validation that blocks the user's intent.
 *
 * Convention: keep the message short and qualified, e.g.
 *   `announceError("Erro ao excluir plano PDI")`
 *
 * Safe outside <LiveAnnouncer/> (returns a no-op).
 */
export function useAnnounceError(): AnnounceErrorFn {
  const ctx = useContext(LiveAnnouncerContext);
  return ctx?.announceError ?? noopError;
}

/**
 * useAnnounceSuccess — assertive announcement for successful mutations.
 *
 * - Channel: `role="alert"` (assertive). Pairs with the visual toast.
 * - Delay:   **120ms by default** (project standard). Lets React commit the
 *            toast first so SRs perceive the live-region change as a separate
 *            event. Without this gap NVDA tends to swallow the message.
 *
 * Signature: `announceSuccess(message, delayMs?)`
 *   - `delayMs` defaults to `120`.
 *   - Pass `0` to announce immediately (tests, or when no toast/UI follows).
 *   - Pass a larger value when the UI needs more time to settle (e.g.
 *     dialogs that close on success and re-render large lists).
 *
 * Convention: "Entidade qualificada + particípio passado", e.g.
 *   `announceSuccess("Plano PDI concluído")`
 *   `announceSuccess("Treinamento concluído com sucesso")`
 *
 * See `docs/a11y-assertive-announces.md` for the full mutation pattern,
 * including the required regression tests (success + error + delay).
 *
 * Safe outside <LiveAnnouncer/> (returns a no-op).
 */
export function useAnnounceSuccess(): AnnounceSuccessFn {
  const ctx = useContext(LiveAnnouncerContext);
  return ctx?.announceSuccess ?? noopSuccess;
}

/**
 * useLiveAnnouncer — returns the full context for specialized needs (like testing all announce types).
 */
export function useLiveAnnouncer() {
  const context = useContext(LiveAnnouncerContext);
  if (!context) {
    throw new Error("useLiveAnnouncer must be used within LiveAnnouncer");
  }
  return context;
}


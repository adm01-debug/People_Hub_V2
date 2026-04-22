/**
 * E2E-style helper para alternar rapidamente entre dois usuários (A e B)
 * dentro da MESMA sessão de teste.
 *
 * Uso:
 *   1. No topo do arquivo de teste, chame `installSessionMocks()` ANTES de
 *      qualquer `import` que dependa de useAuth/supabase/realtime.
 *      Como `vi.mock` precisa ficar no topo do arquivo de teste para ser
 *      içado corretamente, exportamos um `setupSessionMocks` que registra
 *      os mocks e devolvemos o estado mutável que controla a sessão.
 *   2. Use `loginAs`, `logout`, `sendNotification`, `expectAnnouncement`.
 */
import { ReactNode, useState } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";

export type MockUser = { id: string; email: string };
export type Row = {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string | null;
  link: string | null;
  read: boolean;
  created_at: string;
};
export type RealtimeConfig = {
  table: string;
  event: string;
  filter?: string;
  onChange: (payload: { new?: Partial<Row> }) => void;
};

// Estado compartilhado — populado pelos mocks que vivem no arquivo de teste.
export const sessionState: { user: MockUser | null } = { user: null };
export const supabaseStore: { rows: Row[] } = { rows: [] };
export const realtimeRegistry: { configs: Array<{ userId: string; cfg: RealtimeConfig }> } = {
  configs: [],
};

export const TEST_USERS = {
  A: { id: "11111111-1111-1111-1111-111111111111", email: "alice@example.com" },
  B: { id: "22222222-2222-2222-2222-222222222222", email: "bob@example.com" },
} as const;

export function resetSessionHelpers() {
  sessionState.user = null;
  supabaseStore.rows = [];
  realtimeRegistry.configs = [];
}

export async function loginAs(user: MockUser, rerender: () => void) {
  await act(async () => {
    sessionState.user = user;
    rerender();
    await new Promise((r) => setTimeout(r, 20));
  });
}

export async function logout(rerender: () => void) {
  await act(async () => {
    sessionState.user = null;
    realtimeRegistry.configs = [];
    rerender();
    await new Promise((r) => setTimeout(r, 20));
  });
}

export async function sendNotification(targetUserId: string, title: string) {
  const row: Row = {
    id: `n-${Math.random().toString(36).slice(2, 8)}`,
    user_id: targetUserId,
    type: "feedback",
    title,
    message: null,
    link: null,
    read: false,
    created_at: new Date().toISOString(),
  };
  supabaseStore.rows = [row, ...supabaseStore.rows];
  const entry = realtimeRegistry.configs.find(
    (c) =>
      c.userId === targetUserId && c.cfg.table === "notifications" && c.cfg.event === "INSERT",
  );
  if (!entry) {
    // eslint-disable-next-line no-console
    console.log("[helper] registry:", JSON.stringify(realtimeRegistry.configs.map((c) => ({ uid: c.userId, t: c.cfg.table, e: c.cfg.event }))));
    throw new Error(`Nenhum handler INSERT registrado para ${targetUserId}`);
  }
  await act(async () => {
    entry.cfg.onChange({ new: row });
  });
  // Pump RAF/timers para o LiveAnnouncer commitar o setAssertiveMsg.
  for (let i = 0; i < 10; i++) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });
    if (document.querySelector('[role="alert"]')?.textContent) break;
  }
}

export async function expectAnnouncement(text: string) {
  await waitFor(
    () => {
      expect(screen.getByRole("alert")).toHaveTextContent(text, { normalizeWhitespace: true });
    },
    { timeout: 1500 },
  );
}

export function renderSession(ui: ReactNode) {
  let bumpFn: () => void = () => {};
  function Wrapper() {
    const [n, setN] = useState(0);
    bumpFn = () => setN((v) => v + 1);
    return (
      <MemoryRouter>
        <LiveAnnouncer>
          <div key={`session-${sessionState.user?.id ?? "anon"}-${n}`}>{ui}</div>
        </LiveAnnouncer>
      </MemoryRouter>
    );
  }
  const utils = render(<Wrapper />);
  return { ...utils, rerender: () => bumpFn() };
}

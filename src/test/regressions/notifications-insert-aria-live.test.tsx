/**
 * Teste unitário: simula um INSERT na tabela `notifications` (via canal
 * realtime mockado) e verifica que a região aria-live="assertive" da aba
 * atual anuncia EXATAMENTE "Nova notificação: <título>".
 *
 * Por que importa: a string anunciada faz parte do contrato de acessibilidade
 * (SR ouvem essa frase). Qualquer alteração silenciosa (prefixo, separador,
 * priority) quebraria a experiência sem erro de compilação.
 */
import "../mocks/auth";
import "../mocks/supabase";
import { describe, it, expect, vi, afterEach } from "vitest";
import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { ReactNode } from "react";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";
import { useNotifications } from "@/hooks/useNotifications";

type OnChange = (payload: { new?: Record<string, unknown> }) => void;
type RealtimeConfig = { table: string; event: string; filter?: string; onChange: OnChange };

// Captura os handlers registrados pelo hook para que possamos disparar
// um INSERT sintético equivalente ao que o Postgres enviaria via Realtime.
const registered: { configs: RealtimeConfig[] } = { configs: [] };

vi.mock("@/lib/realtime", () => ({
  createRealtimeChannel: (
    _name: string,
    configs: RealtimeConfig[],
    _onStatus?: (status: string) => void,
  ) => {
    registered.configs = configs;
    return { __mock: "notifications-insert" };
  },
}));

function Wrapper({ children }: { children: ReactNode }) {
  return <LiveAnnouncer>{children}</LiveAnnouncer>;
}

function triggerInsert(row: Record<string, unknown>) {
  const insertConfig = registered.configs.find(
    (c) => c.table === "notifications" && c.event === "INSERT",
  );
  if (!insertConfig) throw new Error("INSERT handler não foi registrado pelo useNotifications");
  insertConfig.onChange({ new: row });
}

afterEach(() => {
  registered.configs = [];
});

describe("notifications INSERT → aria-live assertivo", () => {
  it('anuncia exatamente "Nova notificação: <title>" na região assertive', async () => {
    // Monta o hook (registra o canal realtime) dentro do LiveAnnouncer real.
    renderHook(() => useNotifications(), { wrapper: Wrapper });

    // A região assertive é portalada para document.body; o LiveAnnouncer
    // inicializa-a vazia. Garantimos isso antes do trigger para evitar
    // falsos positivos por mensagens residuais de outros testes.
    const alertRegion = await screen.findByRole("alert");
    expect(alertRegion).toHaveTextContent("");
    expect(alertRegion).toHaveAttribute("aria-live", "assertive");
    expect(alertRegion).toHaveAttribute("aria-atomic", "true");

    // Simula o payload que o Supabase Realtime entrega no evento INSERT.
    act(() => {
      triggerInsert({
        id: "n-insert-1",
        user_id: "test-user-id",
        type: "feedback",
        title: "Reunião de 1:1 confirmada",
        message: null,
        link: null,
        read: false,
        created_at: new Date().toISOString(),
      });
    });

    // O hook agenda o announce com setTimeout(150ms) para evitar competição
    // com outros live updates; LiveAnnouncer ainda usa rAF antes de setar a
    // mensagem. waitFor cobre ambos sem precisar de fake timers.
    await waitFor(
      () => {
        expect(screen.getByRole("alert")).toHaveTextContent(
          "Nova notificação: Reunião de 1:1 confirmada",
          { normalizeWhitespace: true },
        );
      },
      { timeout: 1500 },
    );

    // A região polite NÃO deve receber a mesma mensagem (canal errado quebraria
    // expectativa do usuário sobre interrupção do leitor de tela).
    const politeRegion = screen.getByRole("status");
    expect(politeRegion).toHaveAttribute("aria-live", "polite");
    expect(politeRegion).not.toHaveTextContent(/Nova notificação/);
  });

  it("ignora INSERT sem título (não anuncia string vazia/parcial)", async () => {
    renderHook(() => useNotifications(), { wrapper: Wrapper });
    const alertRegion = await screen.findByRole("alert");

    act(() => {
      triggerInsert({
        id: "n-insert-2",
        user_id: "test-user-id",
        type: "system",
        title: undefined,
        read: false,
        created_at: new Date().toISOString(),
      });
    });

    // Aguarda mais que o delay de 150ms para garantir que nada foi anunciado.
    // Envelopado em act() para absorver qualquer flush tardio do LiveAnnouncer.
    await act(async () => {
      await new Promise((r) => setTimeout(r, 300));
    });
    expect(alertRegion).not.toHaveTextContent(/Nova notificação/);
  });

  it("preserva caracteres especiais e acentos no anúncio", async () => {
    renderHook(() => useNotifications(), { wrapper: Wrapper });
    await screen.findByRole("alert");

    const title = "Avaliação 360° — ação requerida (urgente!)";
    act(() => {
      triggerInsert({
        id: "n-insert-3",
        user_id: "test-user-id",
        type: "evaluation",
        title,
        read: false,
        created_at: new Date().toISOString(),
      });
    });

    await waitFor(
      () => {
        expect(screen.getByRole("alert")).toHaveTextContent(`Nova notificação: ${title}`, {
          normalizeWhitespace: true,
        });
      },
      { timeout: 1500 },
    );
  });
});

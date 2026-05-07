/**
 * E2E (component-level): a aba Comentários do /clima exibe APENAS o texto
 * livre do respondente — nunca user_id, nome ou email.
 *
 * Regressão aqui = vazamento de PII com impacto LGPD direto.
 *
 * Estratégia: mocka os hooks de dados do CommentsTab com 3 comentários cujo
 * texto é benigno, mas injeta `user_id` / `user_email` / `user_name` no
 * payload (campos fora do contrato `ClimateComment`). Se o componente
 * renderizar qualquer um por engano (spread, JSON.stringify, etc.), o teste
 * falha. Em seguida, varre o DOM por padrões universais (email, UUID v4) e
 * pelos canários explícitos.
 */
import "../mocks/supabase";
import "../mocks/auth";

import { describe, it, expect, vi } from "vitest";
import { waitFor } from "@testing-library/react";

import { renderWithProviders } from "../utils/renderWithProviders";

// --- Canários injetados no payload mockado ----------------------------------
const CANARY_EMAIL = "respondente.secreto@empresa.com";
const CANARY_NAME = "Maria Canário Confidencial";
const CANARY_UUID = "11111111-2222-4333-8444-555555555555";

vi.mock("@/hooks/useClimate", async () => {
  const actual = await vi.importActual<typeof import("@/hooks/useClimate")>(
    "@/hooks/useClimate",
  );
  return {
    ...actual,
    useClimateComments: () => ({
      comments: [
        {
          question_text: "O que mais te motiva no trabalho?",
          comment: "Adoro a flexibilidade e o time colaborativo.",
          created_at: "2025-04-10T12:00:00.000Z",
          // Campos fora do contrato — se vazarem, o teste falha.
          user_id: CANARY_UUID,
          user_email: CANARY_EMAIL,
          user_name: CANARY_NAME,
        },
        {
          question_text: "O que poderia melhorar?",
          comment: "Mais clareza nas prioridades trimestrais.",
          created_at: "2025-04-11T09:30:00.000Z",
          user_id: "22222222-2222-4333-8444-555555555555",
          user_email: "outro.usuario@empresa.com",
          user_name: "João Silva Vazado",
        },
        {
          question_text: "Algum comentário adicional?",
          comment: "Os processos de onboarding evoluíram bastante.",
          created_at: "2025-04-12T15:45:00.000Z",
          user_id: "33333333-2222-4333-8444-555555555555",
          user_email: "anonimo@empresa.com",
          user_name: "Ana Pessoa Vazada",
        },
      ],
      total: 3,
      loading: false,
    }),
  };
});

vi.mock("@/hooks/useSentimentAnalysis", () => ({
  useSentimentAnalysis: () => ({}),
}));

vi.mock("@/hooks/useKeywordCloud", () => ({
  useKeywordCloud: () => ({ terms: [], loading: false }),
}));

// --- Sob teste ---------------------------------------------------------------

import { CommentsTab } from "@/components/clima/CommentsTab";
import type { Survey } from "@/hooks/useClimate";

const SURVEYS = [
  {
    id: "survey-1",
    name: "Pesquisa Q2 2025",
    description: null,
    start_date: "2025-04-01",
    end_date: "2025-04-30",
    is_anonymous: true,
    status: "active",
    created_at: "2025-04-01T00:00:00.000Z",
    updated_at: "2025-04-01T00:00:00.000Z",
    created_by: null,
  },
] as unknown as Survey[];

const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const UUID_RE =
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i;

describe("E2E: CommentsTab (admin) não exibe PII do respondente", () => {
  it("renderiza apenas texto livre — sem user_id, email ou nome em nenhum card", async () => {
    const { container } = renderWithProviders(<CommentsTab surveys={SURVEYS} />);

    // Sanity positivo: os 3 comentários benignos aparecem.
    await waitFor(() => {
      expect(container.textContent ?? "").toContain("Adoro a flexibilidade");
    });
    const text = container.textContent ?? "";
    expect(text).toContain("Mais clareza nas prioridades");
    expect(text).toContain("Os processos de onboarding");

    // 1) Nenhum email visível em lugar algum.
    const emailMatch = text.match(EMAIL_RE);
    expect(
      emailMatch,
      `Email encontrado no DOM da aba Comentários: "${emailMatch?.[0]}". ` +
        "A aba deve exibir apenas texto livre anonimizado.",
    ).toBeNull();

    // 2) Nenhum UUID (formato user_id do Supabase).
    const uuidMatch = text.match(UUID_RE);
    expect(
      uuidMatch,
      `UUID encontrado no DOM (provável vazamento de user_id): "${uuidMatch?.[0]}".`,
    ).toBeNull();

    // 3) Canários explícitos.
    expect(text).not.toContain(CANARY_EMAIL);
    expect(text).not.toContain(CANARY_NAME);
    expect(text).not.toContain(CANARY_UUID);
    expect(text).not.toContain("João Silva Vazado");
    expect(text).not.toContain("Ana Pessoa Vazada");
    expect(text).not.toContain("outro.usuario@empresa.com");
    expect(text).not.toContain("anonimo@empresa.com");

    // 4) Defesa em profundidade: cada card individualmente.
    const cards = container.querySelectorAll<HTMLElement>("div.rounded-lg.border");
    expect(cards.length).toBeGreaterThan(0);
    for (const card of Array.from(cards)) {
      const cardText = card.textContent ?? "";
      expect(EMAIL_RE.test(cardText), `Email vazou em card: "${cardText}"`).toBe(false);
      expect(UUID_RE.test(cardText), `UUID vazou em card: "${cardText}"`).toBe(false);
    }

    // 5) UX guard: o aviso de anonimato continua presente.
    expect(text).toMatch(/sem identificação|preservar o anonimato/i);
  });

  it("sanity-check: o detector de PII reconhece os padrões testados", () => {
    expect(EMAIL_RE.test("contato foo@bar.com aqui")).toBe(true);
    expect(UUID_RE.test("id 11111111-2222-4333-8444-555555555555 vazou")).toBe(true);
    // Falsos positivos comuns que NÃO devem casar:
    expect(EMAIL_RE.test("preço @ R$ 10")).toBe(false);
    expect(UUID_RE.test("código 1234-5678")).toBe(false);
  });
});

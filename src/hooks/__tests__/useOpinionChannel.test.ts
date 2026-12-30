import { describe, it, expect } from "vitest";
import {
  mapOpinionMessage,
  OPINION_CATEGORIES,
  OPINION_STATUS_LABEL,
} from "@/hooks/useOpinionChannel";

const baseRow = {
  id: "11111111-1111-1111-1111-111111111111",
  body: "O ar-condicionado do 3o andar esta quebrado",
  category: "Ambiente de trabalho",
  status: "new",
  converted_plan_id: null,
  created_at: "2026-07-28T12:00:00.000Z",
  updated_at: "2026-07-28T12:00:00.000Z",
  opinion_channel_replies: [],
  opinion_channel_authors: [],
};

describe("mapOpinionMessage", () => {
  it("mapeia a linha completa do banco", () => {
    const m = mapOpinionMessage(baseRow);
    expect(m.id).toBe(baseRow.id);
    expect(m.body).toBe(baseRow.body);
    expect(m.category).toBe("Ambiente de trabalho");
    expect(m.status).toBe("new");
    expect(m.converted_plan_id).toBeNull();
    expect(m.replies).toEqual([]);
  });

  it("marca is_mine apenas quando a policy devolveu o vinculo de autoria", () => {
    expect(mapOpinionMessage(baseRow).is_mine).toBe(false);
    const mine = mapOpinionMessage({
      ...baseRow,
      opinion_channel_authors: [{ message_id: baseRow.id }],
    });
    expect(mine.is_mine).toBe(true);
  });

  it("nao expoe author_id a partir da mensagem", () => {
    const m = mapOpinionMessage(baseRow);
    expect(Object.keys(m)).not.toContain("author_id");
    expect(Object.keys(m)).not.toContain("user_id");
  });

  it("normaliza categoria, status e data ausentes", () => {
    const m = mapOpinionMessage({ id: "x", body: "abc" });
    expect(m.category).toBeNull();
    expect(m.status).toBe("new");
    expect(m.converted_plan_id).toBeNull();
    expect(m.created_at).toBe("");
  });

  it("aceita replies como objeto unico ou array", () => {
    const single = mapOpinionMessage({
      ...baseRow,
      opinion_channel_replies: { id: "r1", message_id: baseRow.id, body: "ok", author_id: "u", created_at: "2026-07-28T13:00:00.000Z" },
    });
    expect(single.replies).toHaveLength(1);
    expect(single.replies[0].body).toBe("ok");

    const many = mapOpinionMessage({
      ...baseRow,
      opinion_channel_replies: [
        { id: "b", message_id: baseRow.id, body: "2", author_id: null, created_at: "2026-07-28T15:00:00.000Z" },
        { id: "a", message_id: baseRow.id, body: "1", author_id: null, created_at: "2026-07-28T14:00:00.000Z" },
      ],
    });
    expect(many.replies.map((r) => r.body)).toEqual(["1", "2"]);
  });

  it("converte o vinculo em converted_plan_id", () => {
    const m = mapOpinionMessage({ ...baseRow, converted_plan_id: "plan-1", status: "in_review" });
    expect(m.converted_plan_id).toBe("plan-1");
    expect(m.status).toBe("in_review");
  });
});

describe("constantes do canal", () => {
  it("tem rotulo para todos os status do enum", () => {
    expect(Object.keys(OPINION_STATUS_LABEL).sort()).toEqual([
      "answered",
      "archived",
      "in_review",
      "new",
    ]);
  });

  it("nao tem categoria vazia nem duplicada", () => {
    expect(OPINION_CATEGORIES.length).toBeGreaterThan(0);
    expect(new Set(OPINION_CATEGORIES).size).toBe(OPINION_CATEGORIES.length);
    expect(OPINION_CATEGORIES.every((c) => c.trim().length > 0)).toBe(true);
  });
});
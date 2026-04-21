import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const rpcMock = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: rpcMock },
}));

vi.mock("sonner", () => ({
  toast: { info: vi.fn() },
}));

async function loadFresh() {
  vi.resetModules();
  const mod = await import("@/hooks/useNotifications");
  return mod.createNotification;
}

const userA = "00000000-0000-0000-0000-0000000000aa";
const userB = "00000000-0000-0000-0000-0000000000bb";

describe("createNotification cooldown — fluxos reais", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    rpcMock.mockReset();
    rpcMock.mockResolvedValue({ data: "id-1", error: null });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("reação repetida em feedback (mesmo emoji) em rajada → 1 RPC", async () => {
    const createNotification = await loadFresh();
    const payload = {
      userId: userA,
      type: "feedback" as const,
      title: "Nova reação no seu feedback",
      message: "Alguém reagiu com 👍",
    };
    await createNotification(payload);
    vi.advanceTimersByTime(300);
    await createNotification(payload); // descurtir → recurtir rápido
    vi.advanceTimersByTime(800);
    await createNotification(payload);
    expect(rpcMock).toHaveBeenCalledTimes(1);
  });

  it("reação com emoji diferente após 1s → 2 RPCs", async () => {
    const createNotification = await loadFresh();
    const base = {
      userId: userA,
      type: "feedback" as const,
      title: "Nova reação no seu feedback",
    };
    await createNotification({ ...base, message: "Alguém reagiu com ❤️" });
    vi.advanceTimersByTime(1000);
    await createNotification({ ...base, message: "Alguém reagiu com 👍" });
    expect(rpcMock).toHaveBeenCalledTimes(2);
  });

  it("update de KR mesmo valor em rajada → 1 RPC; mudar valor → 2 RPCs", async () => {
    const createNotification = await loadFresh();
    const base = {
      userId: userA,
      type: "objective" as const,
      title: "Progresso de Key Result atualizado",
    };
    await createNotification({ ...base, message: "Novo valor: 7" });
    vi.advanceTimersByTime(200);
    await createNotification({ ...base, message: "Novo valor: 7" });
    vi.advanceTimersByTime(200);
    await createNotification({ ...base, message: "Novo valor: 7" });
    expect(rpcMock).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(500);
    await createNotification({ ...base, message: "Novo valor: 8" });
    expect(rpcMock).toHaveBeenCalledTimes(2);
  });

  it("mesma chave para usuários diferentes não é bloqueada → 2 RPCs", async () => {
    const createNotification = await loadFresh();
    const payload = {
      type: "feedback" as const,
      title: "Nova reação no seu feedback",
      message: "Alguém reagiu com 👍",
    };
    await createNotification({ ...payload, userId: userA });
    vi.advanceTimersByTime(500);
    await createNotification({ ...payload, userId: userB });
    expect(rpcMock).toHaveBeenCalledTimes(2);
  });
});

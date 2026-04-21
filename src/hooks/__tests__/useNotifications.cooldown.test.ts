import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const rpcMock = vi.fn();
const toastInfoMock = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: rpcMock },
}));

vi.mock("sonner", () => ({
  toast: { info: toastInfoMock },
}));

const baseInput = {
  userId: "00000000-0000-0000-0000-000000000001",
  type: "feedback" as const,
  title: "Novo feedback recebido",
  message: "Olá",
};

async function loadFresh() {
  vi.resetModules();
  const mod = await import("@/hooks/useNotifications");
  return mod.createNotification;
}

describe("createNotification cooldown", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    rpcMock.mockReset();
    toastInfoMock.mockReset();
    rpcMock.mockResolvedValue({ data: "id-1", error: null });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("1ª chamada dispara RPC", async () => {
    const createNotification = await loadFresh();
    await createNotification(baseInput);
    expect(rpcMock).toHaveBeenCalledTimes(1);
    expect(rpcMock).toHaveBeenCalledWith(
      "notify_user",
      expect.objectContaining({
        _user_id: baseInput.userId,
        _type: baseInput.type,
        _title: baseInput.title,
        _message: baseInput.message,
      }),
    );
  });

  it("2ª chamada idêntica dentro de 5s é bloqueada", async () => {
    const createNotification = await loadFresh();
    await createNotification(baseInput);
    vi.advanceTimersByTime(1000);
    await createNotification(baseInput);
    expect(rpcMock).toHaveBeenCalledTimes(1);
  });

  it("3ª chamada após 5s passa novamente", async () => {
    const createNotification = await loadFresh();
    await createNotification(baseInput);
    vi.advanceTimersByTime(1000);
    await createNotification(baseInput);
    expect(rpcMock).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(5000);
    await createNotification(baseInput);
    expect(rpcMock).toHaveBeenCalledTimes(2);
  });

  it("chave diferente (message) não é bloqueada", async () => {
    const createNotification = await loadFresh();
    await createNotification(baseInput);
    vi.advanceTimersByTime(500);
    await createNotification({ ...baseInput, message: "Outra mensagem" });
    expect(rpcMock).toHaveBeenCalledTimes(2);
  });

  it("toast.info é chamado quando cooldown bloqueia", async () => {
    const createNotification = await loadFresh();
    await createNotification(baseInput);
    vi.advanceTimersByTime(500);
    await createNotification(baseInput);
    expect(rpcMock).toHaveBeenCalledTimes(1);
    expect(toastInfoMock).toHaveBeenCalledTimes(1);
    expect(toastInfoMock).toHaveBeenCalledWith(
      "Notificação já enviada recentemente",
      expect.objectContaining({ duration: 3000 }),
    );
  });

  it("silent: true suprime o toast no bloqueio", async () => {
    const createNotification = await loadFresh();
    await createNotification({ ...baseInput, silent: true });
    vi.advanceTimersByTime(500);
    await createNotification({ ...baseInput, silent: true });
    expect(rpcMock).toHaveBeenCalledTimes(1);
    expect(toastInfoMock).not.toHaveBeenCalled();
  });
});

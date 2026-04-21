import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const rpcMock = vi.fn();
const toastInfoMock = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: rpcMock },
}));

vi.mock("sonner", () => ({
  toast: { info: toastInfoMock },
}));

async function loadFresh() {
  vi.resetModules();
  const mod = await import("@/hooks/useNotifications");
  return mod.createNotification;
}

const recipientB = "00000000-0000-0000-0000-0000000000bb";
const recipientC = "00000000-0000-0000-0000-0000000000cc";

const baseFeedback = {
  type: "feedback" as const,
  title: "Você recebeu um novo feedback",
};

describe("createNotification — dedupe em fluxo de feedback", () => {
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

  it("2 mensagens diferentes ao mesmo destinatário em rajada → 2 RPCs", async () => {
    const createNotification = await loadFresh();
    await createNotification({
      ...baseFeedback,
      userId: recipientB,
      message: "Ótima entrega no projeto X",
    });
    vi.advanceTimersByTime(200);
    await createNotification({
      ...baseFeedback,
      userId: recipientB,
      message: "Excelente colaboração na reunião",
    });
    expect(rpcMock).toHaveBeenCalledTimes(2);
    expect(rpcMock).toHaveBeenNthCalledWith(
      1,
      "notify_user",
      expect.objectContaining({
        _type: "feedback",
        _user_id: recipientB,
        _message: "Ótima entrega no projeto X",
      }),
    );
    expect(rpcMock).toHaveBeenNthCalledWith(
      2,
      "notify_user",
      expect.objectContaining({
        _type: "feedback",
        _user_id: recipientB,
        _message: "Excelente colaboração na reunião",
      }),
    );
  });

  it("2 mensagens idênticas ao mesmo destinatário em rajada → 1 RPC + 1 toast", async () => {
    const createNotification = await loadFresh();
    const payload = {
      ...baseFeedback,
      userId: recipientB,
      message: "Bom trabalho na demo",
    };
    await createNotification(payload);
    vi.advanceTimersByTime(1000);
    await createNotification(payload);
    expect(rpcMock).toHaveBeenCalledTimes(1);
    expect(toastInfoMock).toHaveBeenCalledTimes(1);
    expect(toastInfoMock).toHaveBeenCalledWith(
      "Notificação já enviada recentemente",
      expect.objectContaining({ duration: 3000 }),
    );
  });

  it("idênticas com silent:true (fluxo real do useFeedbacks) → 1 RPC, 0 toasts", async () => {
    const createNotification = await loadFresh();
    const payload = {
      ...baseFeedback,
      userId: recipientB,
      message: "Bom trabalho na demo",
      link: "/feedback",
      silent: true,
    };
    await createNotification(payload);
    vi.advanceTimersByTime(500);
    await createNotification(payload);
    expect(rpcMock).toHaveBeenCalledTimes(1);
    expect(toastInfoMock).not.toHaveBeenCalled();
  });

  it("mesma mensagem para destinatários diferentes → 2 RPCs", async () => {
    const createNotification = await loadFresh();
    const message = "Bom trabalho na demo";
    await createNotification({ ...baseFeedback, userId: recipientB, message });
    vi.advanceTimersByTime(300);
    await createNotification({ ...baseFeedback, userId: recipientC, message });
    expect(rpcMock).toHaveBeenCalledTimes(2);
    expect(toastInfoMock).not.toHaveBeenCalled();
  });
});

/**
 * E2E-style: alterna login entre usuário A e B na mesma sessão de teste.
 * Garante que após cada `sendNotification` a live region (role="alert") emite
 * exatamente `Nova notificação: <title>` para o usuário logado, sem vazar a
 * mensagem para o outro usuário.
 *
 * O helper `authSessionSwitch` registra `vi.mock` para useAuth/supabase/realtime
 * via `vi.hoisted`, então basta importá-lo no topo deste arquivo.
 */
import { describe, it, beforeEach, afterEach, expect, vi } from "vitest";
import {
  TEST_USERS,
  expectAnnouncement,
  loginAs,
  logout,
  renderSession,
  resetSessionHelpers,
  sendNotification,
} from "../utils/authSessionSwitch";
import { useNotifications } from "@/hooks/useNotifications";

function NotificationsProbe() {
  const { unreadCount } = useNotifications();
  return <div data-testid="unread">{unreadCount}</div>;
}

beforeEach(() => {
  resetSessionHelpers();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("E2E session switch — anúncio aria-live por usuário", () => {
  it("anuncia notificação para A, depois faz logout/login em B e anuncia para B", async () => {
    const { rerender } = renderSession(<NotificationsProbe />);

    await loginAs(TEST_USERS.A, rerender);
    await sendNotification(TEST_USERS.A.id, "Feedback de Alice");
    await expectAnnouncement("Nova notificação: Feedback de Alice");

    await logout(rerender);
    await loginAs(TEST_USERS.B, rerender);

    await sendNotification(TEST_USERS.B.id, "Tarefa atribuída a Bob");
    await expectAnnouncement("Nova notificação: Tarefa atribuída a Bob");
  });

  it("não vaza notificação de A para a sessão de B após troca de usuário", async () => {
    const { rerender } = renderSession(<NotificationsProbe />);

    await loginAs(TEST_USERS.A, rerender);
    await sendNotification(TEST_USERS.A.id, "Mensagem privada de Alice");
    await expectAnnouncement("Nova notificação: Mensagem privada de Alice");

    await logout(rerender);
    await loginAs(TEST_USERS.B, rerender);

    // Após 3s o LiveAnnouncer limpa a região; aguardamos para isolar
    // a próxima asserção do anúncio anterior.
    await new Promise((r) => setTimeout(r, 3100));

    await sendNotification(TEST_USERS.B.id, "Olá Bob");
    await expectAnnouncement("Nova notificação: Olá Bob");

    const alert = document.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain("Olá Bob");
    expect(alert?.textContent).not.toContain("Alice");
  });
});

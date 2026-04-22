/**
 * E2E-style: alterna login entre usuário A e B na mesma sessão de teste e
 * verifica que após cada `sendNotification` a live region (role="alert")
 * emite exatamente `Nova notificação: <title>`.
 *
 * Importante: o helper `authSessionSwitch` precisa ser importado ANTES de
 * qualquer módulo que dependa de `@/hooks/useAuth`, `@/integrations/supabase/client`
 * ou `@/lib/realtime`, pois ele registra os `vi.mock` necessários.
 */
import {
  TEST_USERS,
  expectAnnouncement,
  loginAs,
  logout,
  renderSession,
  resetSessionHelpers,
  sendNotification,
} from "../utils/authSessionSwitch";

import { describe, it, beforeEach, afterEach, expect, vi } from "vitest";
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

    // --- Sessão do usuário A ---
    await loginAs(TEST_USERS.A, rerender);
    // Deixa o useEffect montar o canal realtime para A
    await new Promise((r) => setTimeout(r, 20));

    await sendNotification(TEST_USERS.A.id, "Feedback de Alice");
    await expectAnnouncement("Nova notificação: Feedback de Alice");

    // --- Logout e troca para B ---
    await logout(rerender);
    await loginAs(TEST_USERS.B, rerender);
    await new Promise((r) => setTimeout(r, 20));

    await sendNotification(TEST_USERS.B.id, "Tarefa atribuída a Bob");
    await expectAnnouncement("Nova notificação: Tarefa atribuída a Bob");
  });

  it("não anuncia para B uma notificação destinada a A", async () => {
    const { rerender } = renderSession(<NotificationsProbe />);

    await loginAs(TEST_USERS.A, rerender);
    await new Promise((r) => setTimeout(r, 20));
    await sendNotification(TEST_USERS.A.id, "Mensagem privada de Alice");
    await expectAnnouncement("Nova notificação: Mensagem privada de Alice");

    await logout(rerender);
    await loginAs(TEST_USERS.B, rerender);
    await new Promise((r) => setTimeout(r, 20));

    // Após 3s o LiveAnnouncer limpa a região; aguardamos para garantir
    // que a próxima asserção reflete o estado pós-troca de usuário.
    await new Promise((r) => setTimeout(r, 3100));

    await sendNotification(TEST_USERS.B.id, "Olá Bob");
    await expectAnnouncement("Nova notificação: Olá Bob");

    // A live region atual deve conter apenas o texto destinado a B.
    const alert = document.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain("Olá Bob");
    expect(alert?.textContent).not.toContain("Alice");
  });
});

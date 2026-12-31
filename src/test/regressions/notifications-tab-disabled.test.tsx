/**
 * Regressão (E056 / UI-011): a aba Notificações listava 4 preferências com
 * switches que não gravam nada. Até existir persistência (D08), os controles
 * ficam desabilitados e a tela avisa que ainda não é possível alterá-los.
 */
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { NotificationsTab } from "@/components/configuracoes/NotificationsTab";

describe("NotificationsTab (E056)", () => {
  it("exibe o aviso de preferências indisponíveis", () => {
    render(<NotificationsTab />);
    expect(
      screen.getByText("Ainda não é possível alterar estas preferências"),
    ).toBeInTheDocument();
  });

  it("mantém os 4 controles desabilitados", () => {
    render(<NotificationsTab />);
    const switches = screen.getAllByRole("switch");
    expect(switches).toHaveLength(4);
    for (const sw of switches) {
      expect(sw).toBeDisabled();
    }
  });
});

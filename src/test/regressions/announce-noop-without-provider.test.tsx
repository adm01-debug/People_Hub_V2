import { describe, it, expect } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";
import { useAnnounceSuccess, useAnnounceError, useAnnounce } from "@/hooks/useAnnounce";

/**
 * Quando os helpers de announce são usados FORA do <LiveAnnouncer>, eles
 * devem retornar no-ops silenciosos:
 *  - não devem lançar exceção
 *  - não devem criar/alterar nenhum nó com role="status" ou role="alert"
 *  - não devem inserir as mensagens no DOM
 *
 * Em paralelo, validamos que DENTRO do provider o anúncio chega normalmente,
 * para garantir que o no-op não é apenas um efeito colateral global.
 */

function NoProviderTester() {
  const announceSuccess = useAnnounceSuccess();
  const announceError = useAnnounceError();
  const announce = useAnnounce();
  return (
    <div>
      <button
        onClick={() => {
          announceSuccess("sucesso-sem-provider");
          announceSuccess("sucesso-imediato", 0);
          announceError("erro-sem-provider");
          announce("polite-sem-provider", "polite");
          announce("assertivo-sem-provider", "assertive");
        }}
      >
        go
      </button>
      <span data-testid="sentinel">ok</span>
    </div>
  );
}

function WithProviderTester() {
  const announceSuccess = useAnnounceSuccess();
  return (
    <button onClick={() => announceSuccess("com-provider", 0)}>go</button>
  );
}

describe("useAnnounce* — no-op fora do LiveAnnouncer", () => {
  it("não lança exceção e não altera o DOM ao chamar os helpers sem provider", async () => {
    render(<NoProviderTester />);

    // Snapshot do estado inicial: sem regiões live no DOM
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    const htmlBefore = document.body.innerHTML;

    // Disparar todos os helpers — não deve lançar
    expect(() => fireEvent.click(screen.getByText("go"))).not.toThrow();

    // Aguardar além do delay padrão (120ms) + folga
    await new Promise((r) => setTimeout(r, 250));

    // Continua sem regiões live e sem nenhuma das mensagens no DOM
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.body.textContent ?? "").not.toContain("sucesso-sem-provider");
    expect(document.body.textContent ?? "").not.toContain("sucesso-imediato");
    expect(document.body.textContent ?? "").not.toContain("erro-sem-provider");
    expect(document.body.textContent ?? "").not.toContain("polite-sem-provider");
    expect(document.body.textContent ?? "").not.toContain("assertivo-sem-provider");

    // O DOM permanece estruturalmente igual (apenas a sentinela renderizada)
    expect(document.body.innerHTML).toBe(htmlBefore);
    expect(screen.getByTestId("sentinel")).toBeInTheDocument();
  });

  it("contraprova: dentro do <LiveAnnouncer> o anúncio chega ao role='alert'", async () => {
    render(
      <LiveAnnouncer>
        <WithProviderTester />
      </LiveAnnouncer>,
    );

    // Provider monta as regiões live (status + alert)
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toBeInTheDocument();

    fireEvent.click(screen.getByText("go"));

    await waitFor(
      () => expect(screen.getByRole("alert")).toHaveTextContent("com-provider"),
      { timeout: 500 },
    );
  });
});

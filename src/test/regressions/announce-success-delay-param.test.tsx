import { describe, it, expect } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";
import { useAnnounceSuccess } from "@/hooks/useAnnounce";

function Tester({ delayMs }: { delayMs?: number }) {
  const announceSuccess = useAnnounceSuccess();
  return (
    <button
      onClick={() =>
        delayMs === undefined
          ? announceSuccess("Mensagem padrão")
          : announceSuccess("Mensagem custom", delayMs)
      }
    >
      go
    </button>
  );
}

function Wrapper({ children }: { children: React.ReactNode }) {
  return <LiveAnnouncer>{children}</LiveAnnouncer>;
}

describe("announceSuccess — parâmetro de delay", () => {
  it("usa 120ms por padrão (vazio em ~80ms, presente após delay)", async () => {
    render(
      <Wrapper>
        <Tester />
      </Wrapper>,
    );
    fireEvent.click(screen.getByText("go"));

    const alert = screen.getByRole("alert");
    await new Promise((r) => setTimeout(r, 80));
    expect(alert.textContent).not.toContain("Mensagem padrão");

    await waitFor(() => expect(alert).toHaveTextContent("Mensagem padrão"), {
      timeout: 1000,
    });
  });

  it("delayMs=0 anuncia imediatamente (sem aguardar 120ms)", async () => {
    render(
      <Wrapper>
        <Tester delayMs={0} />
      </Wrapper>,
    );
    fireEvent.click(screen.getByText("go"));

    // requestAnimationFrame interno do LiveAnnouncer ainda precisa rodar,
    // mas deve aparecer bem antes do threshold de 120ms.
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Mensagem custom"), {
      timeout: 80,
    });
  });

  it("delayMs customizado (300ms) respeita o atraso solicitado", async () => {
    render(
      <Wrapper>
        <Tester delayMs={300} />
      </Wrapper>,
    );
    fireEvent.click(screen.getByText("go"));

    const alert = screen.getByRole("alert");

    // Antes do delay customizado: ainda vazio
    await new Promise((r) => setTimeout(r, 200));
    expect(alert.textContent).not.toContain("Mensagem custom");

    // Após o delay: presente
    await waitFor(() => expect(alert).toHaveTextContent("Mensagem custom"), {
      timeout: 1000,
    });
  });
});

import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, beforeEach } from "vitest";
import { RealtimeTestChecklist, type ChecklistChannel } from "./RealtimeTestChecklist";

const loginStep = () => screen.getByRole("button", { name: /Login bem-sucedido/i });

describe("RealtimeTestChecklist", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("sem canal inscrito, o passo de login fica aberto e sem selo", () => {
    render(<RealtimeTestChecklist channels={[]} />);
    expect(loginStep()).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByTestId("system-checked-login")).not.toBeInTheDocument();
  });

  it("com canal PENDING ou CLOSED, o passo de login continua aberto", () => {
    const channels: ChecklistChannel[] = [
      { name: "exams", lastStatus: "PENDING" },
      { name: "leaves", lastStatus: "CLOSED" },
      { name: "jobs", lastStatus: "SUBSCRIBED", disposed: true },
    ];
    render(<RealtimeTestChecklist channels={channels} />);
    expect(loginStep()).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByTestId("system-checked-login")).not.toBeInTheDocument();
  });

  it("com 1 canal inscrito, o passo de login é marcado sozinho com selo do sistema", () => {
    render(<RealtimeTestChecklist channels={[{ name: "exams", lastStatus: "SUBSCRIBED" }]} />);
    expect(loginStep()).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("system-checked-login")).toBeInTheDocument();
    expect(screen.getByText("Conferido pelo sistema")).toBeInTheDocument();
    expect(screen.getByText("1/8")).toBeInTheDocument();
  });

  it("o clique não desmarca o passo conferido pelo sistema", () => {
    render(<RealtimeTestChecklist channels={[{ name: "exams", lastStatus: "SUBSCRIBED" }]} />);
    fireEvent.click(loginStep());
    expect(loginStep()).toHaveAttribute("aria-pressed", "true");
    expect(window.localStorage.getItem("hr:realtime-test-checklist")).toBeNull();
  });

  it("os demais passos seguem manuais e o reset não limpa o passo do sistema", () => {
    render(<RealtimeTestChecklist channels={[{ name: "exams", lastStatus: "SUBSCRIBED" }]} />);
    const manual = screen.getByRole("button", { name: /Navegação entre páginas/i });
    expect(manual).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByTestId("system-checked-navigate")).not.toBeInTheDocument();
    fireEvent.click(manual);
    expect(manual).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("2/8")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Resetar checklist/i }));
    expect(manual).toHaveAttribute("aria-pressed", "false");
    expect(loginStep()).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("1/8")).toBeInTheDocument();
  });

  it("ignora canal disposed mesmo com lastStatus SUBSCRIBED", () => {
    render(<RealtimeTestChecklist channels={[{ name: "a", lastStatus: "SUBSCRIBED", disposed: true }]} />);
    expect(loginStep()).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByTestId("system-checked-login")).not.toBeInTheDocument();
  });
});

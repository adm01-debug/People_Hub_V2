import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PinEmployeeButton } from "@/components/pinned/PinEmployeeButton";

const announceMock = vi.fn();
vi.mock("@/hooks/useAnnounce", () => ({
  useAnnounce: () => announceMock,
}));

function renderBtn(ui: React.ReactElement) {
  return render(<TooltipProvider>{ui}</TooltipProvider>);
}

describe("PinEmployeeButton", () => {
  beforeEach(() => {
    announceMock.mockClear();
  });

  it("renders with aria-label including employee name", () => {
    renderBtn(<PinEmployeeButton employeeName="João Silva" />);
    expect(screen.getByLabelText("Fixar João Silva")).toBeInTheDocument();
  });

  it("does not render when employeeName is empty", () => {
    const { container } = renderBtn(<PinEmployeeButton employeeName="" />);
    expect(container.querySelector("button")).toBeNull();
  });

  it("does not render when employeeName is null", () => {
    const { container } = renderBtn(<PinEmployeeButton employeeName={null} />);
    expect(container.querySelector("button")).toBeNull();
  });

  it("dispatches hr:open-global-search with query + focusTarget on click", () => {
    const spy = vi.spyOn(window, "dispatchEvent");
    renderBtn(<PinEmployeeButton employeeName="Maria Souza" />);
    fireEvent.click(screen.getByLabelText("Fixar Maria Souza"));

    const evt = spy.mock.calls
      .map((c) => c[0])
      .find(
        (e): e is CustomEvent =>
          e instanceof CustomEvent && e.type === "hr:open-global-search",
      );
    expect(evt).toBeTruthy();
    expect(evt!.detail).toEqual({ query: "Maria Souza", focusTarget: "first-pin" });
    spy.mockRestore();
  });

  it("announces SR message on click", () => {
    renderBtn(<PinEmployeeButton employeeName="Carlos" />);
    fireEvent.click(screen.getByLabelText("Fixar Carlos"));
    expect(announceMock).toHaveBeenCalledWith("Abrindo busca para fixar Carlos");
  });

  it("renders icon-text variant with visible label", () => {
    renderBtn(<PinEmployeeButton employeeName="Ana" variant="icon-text" />);
    expect(screen.getByText("Fixar")).toBeInTheDocument();
  });
});

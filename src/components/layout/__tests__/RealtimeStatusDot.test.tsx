import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { RealtimeStatusDot } from "@/components/layout/RealtimeStatusDot";

const mockUseRealtimeStatus = vi.fn(() => "connected" as const);
const mockHasRole = vi.fn((role: string) => role === "admin");

vi.mock("@/hooks/useRealtimeStatus", () => ({
  useRealtimeStatus: () => mockUseRealtimeStatus(),
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ hasRole: mockHasRole }),
}));

vi.mock("@/lib/realtime", () => ({
  getAllRealtimeChannelStatuses: () => [],
  realtimeStatusEmitter: { on: () => () => {} },
}));

vi.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  TooltipTrigger: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  TooltipContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

function renderInRouter() {
  return render(
    <RealtimeStatusDot />,
    {
      wrapper: ({ children }) => <MemoryRouter>{children}</MemoryRouter>,
    },
  );
}

describe("RealtimeStatusDot (E030)", () => {
  beforeEach(() => {
    mockHasRole.mockReset();
    mockUseRealtimeStatus.mockReturnValue("connected");
  });

  it("admin recebe link para /status com convite no rotulo acessivel", () => {
    mockHasRole.mockImplementation((role: string) => role === "admin");
    renderInRouter();
    const el = screen.getByRole("status");
    expect(el.tagName).toBe("A");
    expect(el.getAttribute("href")).toBe("/status");
    expect(el.getAttribute("aria-label")).toContain("Clique para ver detalhes");
  });

  it("usuario sem papel admin ve o indicador sem link e sem convite", () => {
    mockHasRole.mockImplementation(() => false);
    renderInRouter();
    const el = screen.getByRole("status");
    expect(el.tagName).toBe("SPAN");
    expect(el.getAttribute("href")).toBeNull();
    expect(el.getAttribute("aria-label")).toContain("Conexão realtime: Conectado.");
    expect(el.getAttribute("aria-label")).not.toContain("Clique para ver detalhes");
  });
});
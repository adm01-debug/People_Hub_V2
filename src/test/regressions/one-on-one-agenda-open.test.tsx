import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { OneOnOne } from "@/pages/OneOnOne";
import { TooltipProvider } from "@/components/ui/tooltip";

const meetings = vi.hoisted(() => {
  const future = new Date(Date.now() + 2 * 86400000).toISOString();
  const past = new Date(Date.now() - 5 * 86400000).toISOString();
  return [
    {
      id: "m-futura",
      manager_id: "u1",
      report_id: "p1",
      scheduled_at: future,
      duration_minutes: 30,
      status: "scheduled",
      notes: null,
      topics: [],
      actions: [],
      attendance: null,
      report: { id: "p1", full_name: "Ana Souza", job_title: "Analista" },
      manager: { id: "u1", full_name: "Gestor Um", job_title: "Gerente" },
    },
    {
      id: "m-passada",
      manager_id: "u1",
      report_id: "p2",
      scheduled_at: past,
      duration_minutes: 30,
      status: "completed",
      notes: null,
      topics: [],
      actions: [],
      attendance: null,
      report: { id: "p2", full_name: "Bruno Lima", job_title: "Analista" },
      manager: { id: "u1", full_name: "Gestor Um", job_title: "Gerente" },
    },
  ];
});

vi.mock("@/hooks/useAuth", () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => ({ user: { id: "u1" }, roles: ["admin"], hasRole: () => true, loading: false }),
}));

vi.mock("@/components/layout", () => ({
  AppLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/hooks/useOneOnOnesList", () => ({
  useOneOnOnesList: () => ({
    meetings,
    directReports: [
      { id: "p1", full_name: "Ana Souza", job_title: "Analista" },
      { id: "p2", full_name: "Bruno Lima", job_title: "Analista" },
    ],
    stats: { scheduled: 1, overdue: 0, completedThisMonth: 1, completedTotal: 1, cancelledTotal: 0 },
    loading: false,
  }),
}));

vi.mock("@/hooks/useOneOnOneMutations", () => ({
  useOneOnOneMutations: () => ({
    createMeeting: vi.fn(),
    completeMeeting: vi.fn(),
    cancelMeeting: vi.fn(),
    deleteMeeting: vi.fn(),
    confirmAttendance: vi.fn(),
    addTopic: vi.fn(),
    toggleTopicDiscussed: vi.fn(),
    deleteTopic: vi.fn(),
    addAction: vi.fn(),
    toggleActionCompleted: vi.fn(),
    deleteAction: vi.fn(),
    updateMeeting: vi.fn(),
  }),
}));

// A Agenda real é substituída por um botão que dispara onOpenMeeting para cada reunião.
vi.mock("@/components/oneonone", async () => {
  const actual = await vi.importActual<Record<string, unknown>>("@/components/oneonone");
  return {
    ...actual,
    AgendaView: ({ onOpenMeeting }: { onOpenMeeting: (m: unknown) => void }) => (
      <div>
        {meetings.map((m) => (
          <button key={m.id} type="button" onClick={() => onOpenMeeting(m)}>
            {`abrir-${m.id}`}
          </button>
        ))}
      </div>
    ),
  };
});

vi.mock("@/hooks/useViewPreferences", () => ({
  useViewPreferences: () => ({ values: { mode: "week" }, setValues: vi.fn() }),
}));

vi.mock("@/integrations/supabase/client", () => {
  const builder = () => {
    const b: Record<string, unknown> = {
      select: () => b,
      eq: () => b,
      order: () => b,
      maybeSingle: () => Promise.resolve({ data: null, error: null }),
      then: (resolve: (v: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(resolve),
    };
    return b;
  };
  return {
    supabase: {
      from: () => builder(),
      channel: () => ({ on: () => ({ subscribe: () => ({}) }) }),
      removeChannel: () => {},
      auth: { getSession: () => Promise.resolve({ data: { session: null }, error: null }) },
    },
  };
});

let scrollSpy: ReturnType<typeof vi.spyOn>;

const cardHasId = (id: string) => document.getElementById(`one-on-one-card-${id}`);

describe("1:1 — clique na Agenda abre a reunião", () => {
  beforeEach(() => {
    HTMLElement.prototype.scrollIntoView = vi.fn();
    scrollSpy = vi.spyOn(HTMLElement.prototype, "scrollIntoView");
  });

  it("reunião futura troca para a aba Próximas e rola até o cartão", async () => {
    render(
      <TooltipProvider>
        <MemoryRouter>
          <OneOnOne />
        </MemoryRouter>
      </TooltipProvider>,
    );

    fireEvent.click(await screen.findByRole("button", { name: "abrir-m-futura" }));

    await waitFor(() => {
      const card = cardHasId("m-futura");
      expect(card).not.toBeNull();
      expect(card?.closest("[hidden]")).toBeNull();
    });
    await waitFor(() => expect(scrollSpy).toHaveBeenCalled());
  });

  it("reunião passada troca para a aba Histórico e rola até o cartão", async () => {
    render(
      <TooltipProvider>
        <MemoryRouter>
          <OneOnOne />
        </MemoryRouter>
      </TooltipProvider>,
    );

    fireEvent.click(await screen.findByRole("button", { name: "abrir-m-passada" }));

    await waitFor(() => {
      const card = cardHasId("m-passada");
      expect(card).not.toBeNull();
      expect(card?.closest("[hidden]")).toBeNull();
    });
    await waitFor(() => expect(scrollSpy).toHaveBeenCalled());
  });
});

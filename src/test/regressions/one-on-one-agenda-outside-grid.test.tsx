import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AgendaView } from "@/components/oneonone/AgendaView";
import type { OneOnOne, ProfileLite } from "@/hooks/oneonone.types";

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: { id: "m1" }, roles: ["admin"], hasRole: () => true, loading: false }),
}));

vi.mock("@/integrations/supabase/client", () => {
  const builder: Record<string, unknown> = {};
  builder.select = () => builder;
  builder.eq = () => builder;
  builder.maybeSingle = () => Promise.resolve({ data: null, error: null });
  builder.then = (res: (v: unknown) => unknown) =>
    Promise.resolve({ data: [], error: null }).then(res);
  return {
    supabase: {
      from: () => builder,
      auth: { getSession: () => Promise.resolve({ data: { session: null } }) },
      channel: () => ({ on: () => ({ subscribe: () => ({}) }) }),
      removeChannel: () => {},
    },
  };
});

const report: ProfileLite = {
  id: "r1",
  full_name: "Ana Souza",
  job_title: null,
  avatar_url: null,
};

function meeting(id: string, iso: string): OneOnOne {
  return {
    id,
    manager_id: "m1",
    report_id: "r1",
    scheduled_at: iso,
    duration_minutes: 30,
    status: "scheduled",
    notes: null,
    confirmed_at: null,
    created_at: iso,
    updated_at: iso,
    report,
    topics: [],
    actions: [],
  };
}

// Semana de segunda 05/01/2026 a domingo 11/01/2026 (horários locais)
const TERCA_10H = meeting("terca-manha", "2026-01-06T10:00:00");
const QUARTA_21H = meeting("quarta-noite", "2026-01-07T21:00:00");
const SABADO_14H = meeting("sabado-tarde", "2026-01-10T14:00:00");

function renderView(onOpenMeeting = vi.fn()) {
  render(
    <AgendaView
      meetings={[TERCA_10H, QUARTA_21H, SABADO_14H]}
      reports={[report]}
      currentUserId="m1"
      onCreate={vi.fn()}
      onConfirm={vi.fn()}
      onComplete={vi.fn()}
      onOpenMeeting={onOpenMeeting}
    />,
  );
  return onOpenMeeting;
}

function outsideSection() {
  return within(screen.getByTestId("agenda-outside-grid"));
}

describe("AgendaView · reunioes fora da grade", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(2026, 0, 7, 12, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("lista reuniao da noite e de sabado, e nao a de terca de manha", () => {
    renderView();
    const section = outsideSection();

    expect(section.getByText(/quarta, 7 de jan às 21:00/i)).toBeTruthy();
    expect(section.getByText(/sábado, 10 de jan às 14:00/i)).toBeTruthy();
    expect(section.queryByText(/terça, 6 de jan às 10:00/i)).toBeNull();
  });

  it("clicar no item abre a reuniao pelo mesmo handler da grade", async () => {
    const onOpen = renderView();
    const section = outsideSection();

    await userEvent.click(section.getByText(/quarta, 7 de jan às 21:00/i));

    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen.mock.calls[0][0].id).toBe("quarta-noite");
  });

  it("nao renderiza a secao quando todas as reunioes estao na grade", () => {
    render(
      <AgendaView
        meetings={[TERCA_10H]}
        reports={[report]}
        currentUserId="m1"
        onCreate={vi.fn()}
        onConfirm={vi.fn()}
        onComplete={vi.fn()}
        onOpenMeeting={vi.fn()}
      />,
    );
    expect(screen.queryByText("Fora do horário da grade")).toBeNull();
  });
});

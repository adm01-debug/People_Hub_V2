import "../mocks/auth";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";
import type { TrainingWithEnrollment } from "@/hooks/useTrainings";

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    message: vi.fn(),
  }),
}));

vi.mock("@/hooks/useNotifications", () => ({
  createNotification: vi.fn().mockResolvedValue(undefined),
  useNotifications: () => ({ notifications: [], unreadCount: 0, markAsRead: vi.fn(), markAllAsRead: vi.fn() }),
}));

const updateSpy = vi.fn();

function thenable(result: { data: unknown; error: unknown }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const builder: any = {
    then: (resolve: (v: { data: unknown; error: unknown }) => unknown) => Promise.resolve(result).then(resolve),
    eq: () => thenable(result),
    select: () => thenable(result),
    order: () => thenable(result),
    limit: () => thenable(result),
    maybeSingle: () => Promise.resolve(result),
    single: () => Promise.resolve(result),
  };
  return builder;
}

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn((table: string) => ({
      insert: () => thenable({ data: null, error: null }),
      update: (payload: unknown) => {
        updateSpy(table, payload);
        return thenable({ data: null, error: null });
      },
      delete: () => thenable({ data: null, error: null }),
      upsert: () => thenable({ data: null, error: null }),
      select: () =>
        table === "training_enrollments"
          ? thenable({ data: { id: "enr1", trainings: { title: "Curso X" } }, error: null })
          : thenable({ data: [], error: null }),
    })),
    rpc: vi.fn(() => Promise.resolve({ data: null, error: null })),
    channel: vi.fn(() => ({ on: vi.fn().mockReturnThis(), subscribe: vi.fn() })),
    removeChannel: vi.fn(),
  },
}));

import { useTrainingMutations } from "@/hooks/useTrainings";
import { CertificateDialog } from "@/components/trainings/CertificateDialog";

const enrollmentId = "abcdef12-3456-7890-abcd-ef1234567890";
const certificateCode = "ABCDEF12";

const training = {
  id: "t1",
  title: "Curso X",
  duration_minutes: 120,
  enrollment: {
    id: enrollmentId,
    training_id: "t1",
    user_id: "test-user-id",
    status: "completed",
    progress: 100,
    completed_at: "2025-06-01T10:00:00.000Z",
    enrolled_at: "2025-05-01T10:00:00.000Z",
    notify_before_days: 3,
  },
} as unknown as TrainingWithEnrollment;

function Wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return (
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <LiveAnnouncer>{children}</LiveAnnouncer>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

function ProgressTester() {
  const { updateProgress } = useTrainingMutations();
  return <button onClick={() => updateProgress(enrollmentId, 100)}>concluir</button>;
}

describe("certificado — rótulo e payload (E054 / D30)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("mostra 'Código do certificado' e não promete verificação", () => {
    render(
      <CertificateDialog training={training} learnerName="Fulana" open onOpenChange={() => {}} />,
    );
    expect(screen.getByText(`Código do certificado: ${certificateCode}`)).toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(/verifica/i);
  });

  it("concluir progresso grava completed_at sem persistir cert://", async () => {
    render(
      <Wrapper>
        <ProgressTester />
      </Wrapper>,
    );
    await act(async () => {
      screen.getByText("concluir").click();
    });
    await waitFor(() => expect(updateSpy).toHaveBeenCalled());
    const [table, payload] = updateSpy.mock.calls[0] as [string, Record<string, unknown>];
    expect(table).toBe("training_enrollments");
    expect(payload).toMatchObject({ progress: 100, status: "completed" });
    expect(typeof payload.completed_at).toBe("string");
    expect(payload).not.toHaveProperty("certificate_url");
    expect(JSON.stringify(payload)).not.toContain("cert://");
  });
});
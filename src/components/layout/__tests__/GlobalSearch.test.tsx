import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/utils/renderWithProviders";

const navigateMock = vi.fn();
const addRecentMock = vi.fn();
const clearRecentMock = vi.fn();
const pinMock = vi.fn();
const unpinMock = vi.fn();

let pinnedItemsMock: Array<{
  id: string;
  kind: "profile" | "objective" | "feedback" | "training";
  label: string;
  sublabel?: string;
  path: string;
  ts: number;
}> = [];
let isPinnedMock: (id: string, kind: string) => boolean = () => false;

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return { ...actual, useNavigate: () => navigateMock };
});

vi.mock("@/hooks/useGlobalSearchIndex", () => ({
  useGlobalSearchIndex: () => ({
    data: {
      profiles: [
        {
          id: "p1",
          full_name: "Ana Costa",
          job_title: "Engineer",
          department: "Tech",
          avatar_url: null,
        },
      ],
      objectives: [
        {
          id: "o1",
          title: "Aumentar receita",
          period: "2025-Q1",
          scope: "company",
          status: "in_progress",
        },
      ],
      feedbacks: [],
      trainings: [],
    },
    loading: false,
    refresh: vi.fn(),
  }),
}));

vi.mock("@/hooks/useRecentSearches", async () => {
  const actual = await vi.importActual<typeof import("@/hooks/useRecentSearches")>(
    "@/hooks/useRecentSearches"
  );
  return {
    ...actual,
    useRecentSearches: () => ({
      items: [],
      add: addRecentMock,
      clear: clearRecentMock,
    }),
  };
});

vi.mock("@/hooks/usePinnedSearches", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/hooks/usePinnedSearches")>();
  return {
    ...actual,
    MAX_PINNED_ITEMS: 10,
    usePinnedSearches: () => ({
      items: pinnedItemsMock,
      pin: pinMock,
      unpin: unpinMock,
      isPinned: (id: string, kind: string) => isPinnedMock(id, kind),
      clear: vi.fn(),
    }),
    usePinnedSearchesSyncStatus: () => ({ status: 'synced', lastSyncedAt: Date.now(), lastSyncSource: 'server' }),
  };
});

import { GlobalSearch } from "@/components/layout/GlobalSearch";

describe("GlobalSearch", () => {
  beforeEach(() => {
    navigateMock.mockClear();
    addRecentMock.mockClear();
    clearRecentMock.mockClear();
    pinMock.mockClear();
    unpinMock.mockClear();
    pinnedItemsMock = [];
    isPinnedMock = () => false;
  });

  it("opens via Ctrl+K shortcut", async () => {
    renderWithProviders(<GlobalSearch />);
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(
      await screen.findByPlaceholderText(/Buscar colaboradores/i)
    ).toBeInTheDocument();
  });

  it("filters results when typing", async () => {
    const user = userEvent.setup();
    renderWithProviders(<GlobalSearch />);

    await user.click(screen.getByRole("button", { name: /Abrir busca global/i }));
    const input = await screen.findByPlaceholderText(/Buscar colaboradores/i);
    await user.type(input, "Costa");

    expect(await screen.findByText("Ana Costa")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText("Aumentar receita")).not.toBeInTheDocument();
    });
  });

  it("navigates and records recent on selecting a result", async () => {
    const user = userEvent.setup();
    renderWithProviders(<GlobalSearch />);

    await user.click(screen.getByRole("button", { name: /Abrir busca global/i }));
    const input = await screen.findByPlaceholderText(/Buscar colaboradores/i);
    await user.type(input, "Ana");

    const item = await screen.findByText("Ana Costa");
    await user.click(item);

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith("/feedback?to=p1");
    });
    expect(addRecentMock).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "p1",
        kind: "profile",
        label: "Ana Costa",
        path: "/feedback?to=p1",
      })
    );
    await waitFor(() => {
      expect(screen.queryByPlaceholderText(/Buscar colaboradores/i)).not.toBeInTheDocument();
    });
  });

  it("pins a result via the pin button without navigating", async () => {
    const user = userEvent.setup();
    renderWithProviders(<GlobalSearch />);

    await user.click(screen.getByRole("button", { name: /Abrir busca global/i }));
    const input = await screen.findByPlaceholderText(/Buscar colaboradores/i);
    await user.type(input, "Ana");

    await screen.findByText("Ana Costa");
    const pinButtons = await screen.findAllByRole("button", { name: /Fixar no Cmd\+K/i });
    await user.click(pinButtons[0]);

    expect(pinMock).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "p1",
        kind: "profile",
        label: "Ana Costa",
        path: "/feedback?to=p1",
      })
    );
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it("shows pinned section before recents when query is empty", async () => {
    pinnedItemsMock = [
      {
        id: "p1",
        kind: "profile",
        label: "Ana Costa",
        sublabel: "Engineer",
        path: "/feedback?to=p1",
        ts: Date.now(),
      },
    ];
    isPinnedMock = (id, kind) => id === "p1" && kind === "profile";

    const user = userEvent.setup();
    renderWithProviders(<GlobalSearch />);

    await user.click(screen.getByRole("button", { name: /Abrir busca global/i }));
    await screen.findByPlaceholderText(/Buscar colaboradores/i);

    const pinnedHeading = await screen.findByText("Fixados");
    expect(pinnedHeading).toBeInTheDocument();

    // Pinned section should contain Ana Costa
    const pinnedGroup = pinnedHeading.closest("[cmdk-group]") as HTMLElement | null;
    expect(pinnedGroup).not.toBeNull();
    expect(within(pinnedGroup!).getByText("Ana Costa")).toBeInTheDocument();
  });

  it("records a quick command in recents when executed via '>' mode", async () => {
    const user = userEvent.setup();
    renderWithProviders(<GlobalSearch />);

    await user.click(screen.getByRole("button", { name: /Abrir busca global/i }));
    const input = await screen.findByPlaceholderText(/Buscar colaboradores/i);
    await user.type(input, ">");

    const item = await screen.findByText("Criar feedback");
    await user.click(item);

    expect(addRecentMock).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "new-feedback",
        kind: "command",
        label: "Criar feedback",
        sublabel: "Envie um novo feedback",
        path: "/feedback?action=new",
      })
    );
    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith("/feedback?action=new");
    });
  });
});

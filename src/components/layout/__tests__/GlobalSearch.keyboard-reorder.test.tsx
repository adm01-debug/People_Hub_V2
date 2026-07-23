import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/utils/renderWithProviders";

const navigateMock = vi.fn();
const reorderMock = vi.fn();
const announceMock = vi.fn();

const pinnedItemsMock = [
  { id: "p1", kind: "profile" as const, label: "Ana Costa", sublabel: "Engineer", path: "/feedback?to=p1", ts: 1 },
  { id: "p2", kind: "profile" as const, label: "Bruno Lima", sublabel: "Designer", path: "/feedback?to=p2", ts: 2 },
  { id: "p3", kind: "profile" as const, label: "Carla Souza", sublabel: "PM", path: "/feedback?to=p3", ts: 3 },
];

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return { ...actual, useNavigate: () => navigateMock };
});

vi.mock("@/hooks/useGlobalSearchIndex", () => ({
  useGlobalSearchIndex: () => ({
    data: { profiles: [], objectives: [], feedbacks: [], trainings: [] },
    loading: false,
    refresh: vi.fn(),
  }),
}));

vi.mock("@/hooks/useRecentSearches", async () => {
  const actual = await vi.importActual<typeof import("@/hooks/useRecentSearches")>(
    "@/hooks/useRecentSearches",
  );
  return {
    ...actual,
    useRecentSearches: () => ({ items: [], add: vi.fn(), clear: vi.fn() }),
  };
});

vi.mock("@/hooks/usePinnedSearches", () => ({
  MAX_PINNED_ITEMS: 10,
  usePinnedSearches: () => ({
    items: pinnedItemsMock,
    pin: vi.fn(),
    unpin: vi.fn(),
    isPinned: () => false,
    reorder: reorderMock,
    clear: vi.fn(),
  }),
  usePinnedSearchesSyncStatus: () => ({ status: "synced", lastSyncedAt: null, lastSyncSource: null, tick: 0, retry: vi.fn() }),
  setPinnedStateDirect: vi.fn(),
  subscribePinnedDiff: () => () => {},
}));

vi.mock("@/hooks/useAnnounce", () => ({
  useAnnounce: () => announceMock,
  useAnnounceError: () => vi.fn(),
  useAnnounceSuccess: () => vi.fn(),
}));

import { GlobalSearch } from "@/components/layout/GlobalSearch";

async function openDialogAndFocusFirst() {
  const user = userEvent.setup();
  renderWithProviders(<GlobalSearch />);
  await user.click(screen.getByRole("button", { name: /Abrir busca global/i }));
  await screen.findByPlaceholderText(/Buscar colaboradores/i);
  // Wait for pinned items rendered
  await waitFor(() => {
    expect(document.querySelectorAll('[cmdk-item][data-value^="fixado "]').length).toBe(3);
  });
  return user;
}

function selectPinnedAt(index: number) {
  const items = document.querySelectorAll<HTMLElement>('[cmdk-item][data-value^="fixado "]');
  items.forEach((el) => el.removeAttribute("data-selected"));
  items[index]?.setAttribute("data-selected", "true");
}

describe("GlobalSearch keyboard reorder", () => {
  beforeEach(() => {
    reorderMock.mockClear();
    announceMock.mockClear();
    navigateMock.mockClear();
  });

  it("Alt+↓ moves the selected pinned item one position down", async () => {
    await openDialogAndFocusFirst();
    selectPinnedAt(1); // Bruno Lima
    fireEvent.keyDown(window, { key: "ArrowDown", altKey: true });
    expect(reorderMock).toHaveBeenCalledWith("p2", "profile", "p3", "profile");
    expect(announceMock).toHaveBeenCalledWith(
      expect.stringMatching(/Bruno Lima movido.*para posição 3 de 3/),
      "polite",
    );
  });

  it("Alt+↑ moves the selected pinned item one position up", async () => {
    await openDialogAndFocusFirst();
    selectPinnedAt(2); // Carla
    fireEvent.keyDown(window, { key: "ArrowUp", altKey: true });
    expect(reorderMock).toHaveBeenCalledWith("p3", "profile", "p2", "profile");
    expect(announceMock).toHaveBeenCalledWith(
      expect.stringMatching(/Carla Souza movido.*para posição 2 de 3/),
      "polite",
    );
  });

  it("Alt+Home moves the last item to the top", async () => {
    await openDialogAndFocusFirst();
    selectPinnedAt(2);
    fireEvent.keyDown(window, { key: "Home", altKey: true });
    expect(reorderMock).toHaveBeenCalledWith("p3", "profile", "p1", "profile");
    expect(announceMock).toHaveBeenCalledWith(
      expect.stringMatching(/posição 1 de 3/),
      "polite",
    );
  });

  it("Alt+End moves the first item to the bottom", async () => {
    await openDialogAndFocusFirst();
    selectPinnedAt(0);
    fireEvent.keyDown(window, { key: "End", altKey: true });
    expect(reorderMock).toHaveBeenCalledWith("p1", "profile", "p3", "profile");
  });

  it("Alt+↑ on the first item announces no-op without reordering", async () => {
    await openDialogAndFocusFirst();
    selectPinnedAt(0);
    fireEvent.keyDown(window, { key: "ArrowUp", altKey: true });
    expect(reorderMock).not.toHaveBeenCalled();
    expect(announceMock).toHaveBeenCalledWith(
      expect.stringMatching(/Ana Costa já está na primeira posição/),
      "polite",
    );
  });

  it("Alt+↓ on the last item announces no-op without reordering", async () => {
    await openDialogAndFocusFirst();
    selectPinnedAt(2);
    fireEvent.keyDown(window, { key: "ArrowDown", altKey: true });
    expect(reorderMock).not.toHaveBeenCalled();
    expect(announceMock).toHaveBeenCalledWith(
      expect.stringMatching(/Carla Souza já está na última posição/),
      "polite",
    );
  });

  it("does not navigate when Alt+arrow fires (preventDefault on cmdk)", async () => {
    await openDialogAndFocusFirst();
    selectPinnedAt(1);
    fireEvent.keyDown(window, { key: "ArrowDown", altKey: true });
    expect(navigateMock).not.toHaveBeenCalled();
  });
});

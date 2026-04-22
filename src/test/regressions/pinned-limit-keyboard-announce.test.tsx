/**
 * Regressão: ao tentar fixar com teclado (Enter/Espaço) quando o limite de
 * fixados está cheio, o Cmd+K dispara anúncio SR "limite atingido" e NÃO
 * adiciona o item ao estado de fixados.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/utils/renderWithProviders";

const { announceMock, pinMock, unpinMock, toastWarningMock } = vi.hoisted(() => ({
  announceMock: vi.fn(),
  pinMock: vi.fn(),
  unpinMock: vi.fn(),
  toastWarningMock: vi.fn(),
}));

const PINNED_LIMIT = 3;
const pinnedItemsMock = Array.from({ length: PINNED_LIMIT }, (_, i) => ({
  id: `pin-${i}`,
  kind: "profile" as const,
  label: `Fixado ${i}`,
  path: `/feedback?to=pin-${i}`,
  ts: Date.now() - i,
}));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return { ...actual, useNavigate: () => vi.fn() };
});

vi.mock("@/hooks/useAnnounce", () => ({
  useAnnounce: () => announceMock,
  useAnnounceError: () => vi.fn(),
  useAnnounceSuccess: () => vi.fn(),
}));

vi.mock("@/hooks/usePinnedLimit", () => ({
  usePinnedLimit: () => ({
    limit: PINNED_LIMIT,
    setLimit: vi.fn(),
    loading: false,
    error: null,
  }),
  DEFAULT_PINNED_LIMIT: 10,
  MIN_PINNED_LIMIT: 5,
  MAX_PINNED_LIMIT: 50,
}));

vi.mock("@/hooks/useGlobalSearchIndex", () => ({
  useGlobalSearchIndex: () => ({
    data: {
      profiles: [
        {
          id: "p-new",
          full_name: "Novo Candidato",
          job_title: "Designer",
          department: "Produto",
          avatar_url: null,
        },
      ],
      objectives: [],
      feedbacks: [],
      trainings: [],
    },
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
  MAX_PINNED_ITEMS: 50,
  usePinnedSearches: () => ({
    items: pinnedItemsMock,
    pin: pinMock,
    unpin: unpinMock,
    isPinned: () => false,
    reorder: vi.fn(),
    clear: vi.fn(),
  }),
  setPinnedStateDirect: vi.fn(),
  subscribePinnedDiff: () => () => {},
  useRemovalHistory: () => ({
    entries: [],
    restore: vi.fn(),
    restoreOne: vi.fn(),
    clear: vi.fn(),
  }),
}));

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), {
    warning: toastWarningMock,
    success: vi.fn(),
    error: vi.fn(),
  }),
}));

import { GlobalSearch } from "@/components/layout/GlobalSearch";

describe("Limite de fixados — feedback por teclado no Cmd+K", () => {
  beforeEach(() => {
    announceMock.mockClear();
    pinMock.mockClear();
    toastWarningMock.mockClear();
  });

  async function openAndFocusPinButton() {
    const user = userEvent.setup();
    renderWithProviders(<GlobalSearch />);
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const input = await screen.findByPlaceholderText(/Buscar colaboradores/i);
    await user.type(input, "Novo");
    await screen.findByText("Novo Candidato");
    const pinButtons = await screen.findAllByRole("button", { name: /Fixar no Cmd\+K/i });
    const pinButton = pinButtons[0];
    pinButton.focus();
    expect(document.activeElement).toBe(pinButton);
    return { user, pinButton };
  }

  it("Enter no botão de fixar quando o limite está cheio anuncia 'limite atingido' e NÃO fixa", async () => {
    await openAndFocusPinButton();
    // Enter num <button> focado dispara click nativamente; usamos keyDown+click
    // para garantir que mesmo se cmdk capturar o keydown, o click do botão
    // (semântica equivalente a Enter no foco) ainda execute o branch do limite.
    fireEvent.keyDown(document.activeElement!, { key: "Enter" });
    fireEvent.click(document.activeElement!);

    await waitFor(() => {
      expect(announceMock).toHaveBeenCalled();
    });
    const message = announceMock.mock.calls[0][0] as string;
    expect(message).toMatch(new RegExp(`Limite de ${PINNED_LIMIT} fixados atingido`, "i"));
    expect(announceMock.mock.calls[0][1]).toBe("assertive");

    expect(pinMock).not.toHaveBeenCalled();
    expect(toastWarningMock).toHaveBeenCalled();
  });

  it("Espaço no botão de fixar quando o limite está cheio anuncia 'limite atingido' e NÃO fixa", async () => {
    const { user } = await openAndFocusPinButton();
    await user.keyboard(" ");

    await waitFor(() => {
      expect(announceMock).toHaveBeenCalled();
    });
    expect(announceMock.mock.calls[0][0]).toMatch(/limite de \d+ fixados atingido/i);
    expect(pinMock).not.toHaveBeenCalled();
  });
});

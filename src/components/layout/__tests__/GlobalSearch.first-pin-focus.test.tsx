import "@/test/mocks/auth";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils/renderWithProviders";
import type { SearchIndex } from "@/hooks/useGlobalSearchIndex";

const announceMock = vi.fn();

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return { ...actual, useNavigate: () => vi.fn() };
});

let mockData: SearchIndex = {
  profiles: [
    { id: "p1", full_name: "João Silva", job_title: "Dev", department: "Tech", avatar_url: null },
  ],
  objectives: [],
  feedbacks: [],
  trainings: [],
};

vi.mock("@/hooks/useGlobalSearchIndex", () => ({
  useGlobalSearchIndex: () => ({ data: mockData, loading: false, refresh: vi.fn() }),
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
    items: [],
    pin: vi.fn(),
    unpin: vi.fn(),
    isPinned: () => false,
    reorder: vi.fn(),
    clear: vi.fn(),
  }),
  setPinnedStateDirect: vi.fn(),
  subscribePinnedDiff: () => () => {},
}));

vi.mock("@/hooks/useAnnounce", () => ({
  useAnnounce: () => announceMock,
}));

import { GlobalSearch } from "@/components/layout/GlobalSearch";

async function flushFrames() {
  // Run two RAF cycles plus microtasks.
  await act(async () => {
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    await new Promise((r) => requestAnimationFrame(() => r(null)));
  });
}

describe("GlobalSearch — first-pin focus", () => {
  beforeEach(() => {
    announceMock.mockClear();
    mockData = {
      profiles: [
        { id: "p1", full_name: "João Silva", job_title: "Dev", department: "Tech", avatar_url: null },
      ],
      objectives: [],
      feedbacks: [],
      trainings: [],
    };
  });

  it("focuses the first pin button when opened with focusTarget=first-pin", async () => {
    renderWithProviders(<GlobalSearch />);

    act(() => {
      window.dispatchEvent(
        new CustomEvent("hr:open-global-search", {
          detail: { query: "joão", focusTarget: "first-pin" },
        }),
      );
    });

    await screen.findByPlaceholderText(/Buscar colaboradores/i);
    await screen.findByText("João Silva");
    await flushFrames();

    await waitFor(() => {
      const pinBtn = document.querySelector<HTMLButtonElement>(
        '[cmdk-list] [data-pin-toggle="true"]',
      );
      expect(pinBtn).not.toBeNull();
      expect(document.activeElement).toBe(pinBtn);
    });

    expect(
      announceMock.mock.calls.some((c) => /Pressione Enter para fixar/i.test(c[0])),
    ).toBe(true);
  });

  it("keeps focus on input when opened without focusTarget", async () => {
    renderWithProviders(<GlobalSearch />);

    act(() => {
      window.dispatchEvent(
        new CustomEvent("hr:open-global-search", { detail: { query: "joão" } }),
      );
    });

    const input = await screen.findByPlaceholderText(/Buscar colaboradores/i);
    await flushFrames();

    expect(document.activeElement).toBe(input);
    expect(
      announceMock.mock.calls.some((c) => /Pressione Enter para fixar/i.test(c[0])),
    ).toBe(false);
  });

  it("falls back to input focus when focusTarget=first-pin but no results", async () => {
    mockData = { profiles: [], objectives: [], feedbacks: [], trainings: [] };
    renderWithProviders(<GlobalSearch />);

    act(() => {
      window.dispatchEvent(
        new CustomEvent("hr:open-global-search", {
          detail: { query: "zzznoresults", focusTarget: "first-pin" },
        }),
      );
    });

    const input = await screen.findByPlaceholderText(/Buscar colaboradores/i);
    await flushFrames();

    // No throw, no pin button focused.
    expect(document.querySelector('[cmdk-list] [data-pin-toggle="true"]')).toBeNull();
    expect(document.activeElement).toBe(input);
  });
});

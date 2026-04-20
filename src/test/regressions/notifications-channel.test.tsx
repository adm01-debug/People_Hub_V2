import "../mocks/auth";
import { supabaseMock } from "../mocks/supabase";
import { describe, it, expect, beforeEach } from "vitest";
import { waitFor } from "@testing-library/react";
import { renderWithProviders } from "../utils/renderWithProviders";
import { NotificationsBell } from "@/components/notifications/NotificationsBell";
import Notificacoes from "@/pages/Notificacoes";

describe("notifications realtime channels — regression", () => {
  beforeEach(() => {
    supabaseMock.channel.mockClear();
  });

  it("creates unique channel names when Bell + Notificacoes mount together", async () => {
    renderWithProviders(
      <>
        <NotificationsBell />
        <Notificacoes />
      </>,
    );

    const collect = () =>
      (supabaseMock.channel.mock.calls as unknown as unknown[][])
        .map((c) => c[0] as string)
        .filter((n) => typeof n === "string" && n.startsWith("notif-rt-"));

    await waitFor(() => {
      expect(collect().length).toBeGreaterThanOrEqual(2);
    });

    const names = collect();

    // All channel names must be unique — duplicate IDs caused the original bug.
    expect(new Set(names).size).toBe(names.length);

    // Each name must include the user id and a useId-generated suffix.
    for (const n of names) {
      expect(n).toMatch(/^notif-rt-test-user-id-.+/);
    }
  });
});

import { describe, it, expect, beforeEach, vi } from "vitest";
import "@/test/mocks/supabase";
import { supabaseMock } from "@/test/mocks/supabase";

/**
 * Regression tests for the notify-cron-failures edge function logic.
 *
 * The edge function runs in Deno and cannot be imported here directly,
 * so this test exercises the same flow against the mocked Supabase client
 * to lock in: (1) calls notify_user with type='system' and link='cron-failure://{runid}',
 * (2) skips when a notification with the same link already exists.
 */

interface CronFailure {
  runid: number;
  jobid: number;
  jobname: string | null;
  status: string;
  start_time: string;
  end_time: string | null;
  return_message: string | null;
}

async function runFailureNotifier(opts: {
  failures: CronFailure[];
  existingLinks: Set<string>;
  adminIds: string[];
}) {
  const { failures, existingLinks, adminIds } = opts;

  supabaseMock.rpc.mockImplementation((fn: string, args?: Record<string, unknown>) => {
    if (fn === "get_cron_failures_recent") {
      return Promise.resolve({ data: failures, error: null });
    }
    if (fn === "notify_user") {
      return Promise.resolve({
        data: `notif-${(args?._user_id as string) ?? ""}-${(args?._link as string) ?? ""}`,
        error: null,
      });
    }
    return Promise.resolve({ data: null, error: null });
  });

  supabaseMock.from.mockImplementation((table: string) => {
    if (table === "user_roles") {
      const builder = {
        select: () => builder,
        eq: () => Promise.resolve({ data: adminIds.map((id) => ({ user_id: id })), error: null }),
      };
      return builder as never;
    }
    if (table === "notifications") {
      const state: { link?: string } = {};
      const builder = {
        select: () => builder,
        eq: (col: string, val: string) => {
          if (col === "link") state.link = val;
          return builder;
        },
        limit: () => builder,
        maybeSingle: () =>
          Promise.resolve({
            data: state.link && existingLinks.has(state.link) ? { id: "existing" } : null,
            error: null,
          }),
      };
      return builder as never;
    }
    return { select: () => ({ eq: () => Promise.resolve({ data: [], error: null }) }) } as never;
  });

  // Replicate the edge function flow
  const { data: list } = await supabaseMock.rpc("get_cron_failures_recent", { _minutes: 10 });
  const { data: roles } = await (supabaseMock.from("user_roles").select("user_id") as never as {
    eq: (k: string, v: string) => Promise<{ data: { user_id: string }[] | null }>;
  }).eq("role", "admin");

  const admins = (roles ?? []).map((r) => r.user_id);
  let sent = 0;
  let skipped = 0;
  for (const f of (list ?? []) as CronFailure[]) {
    const link = `cron-failure://${f.runid}`;
    const { data: existing } = await (supabaseMock
      .from("notifications")
      .select("id") as never as {
      eq: (k: string, v: string) => {
        limit: (n: number) => { maybeSingle: () => Promise<{ data: unknown }> };
      };
    })
      .eq("link", link)
      .limit(1)
      .maybeSingle();
    if (existing) {
      skipped++;
      continue;
    }
    for (const userId of admins) {
      await supabaseMock.rpc("notify_user", {
        _user_id: userId,
        _type: "system",
        _title: `⚠️ Job agendado falhou: ${f.jobname ?? `job#${f.jobid}`}`,
        _message: `${f.status} — ${f.return_message ?? ""}`,
        _link: link,
      });
      sent++;
    }
  }
  return { sent, skipped };
}

describe("cron failure notifications", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("notifies all admins for a new failure with type=system and link=cron-failure://{runid}", async () => {
    const result = await runFailureNotifier({
      failures: [
        {
          runid: 42,
          jobid: 7,
          jobname: "notify-training-due-soon-daily",
          status: "failed",
          start_time: new Date().toISOString(),
          end_time: new Date().toISOString(),
          return_message: "ERROR: connection refused",
        },
      ],
      existingLinks: new Set(),
      adminIds: ["admin-1", "admin-2"],
    });

    expect(result).toEqual({ sent: 2, skipped: 0 });

    const notifyCalls = supabaseMock.rpc.mock.calls.filter(
      ([fn]) => fn === "notify_user",
    );
    expect(notifyCalls).toHaveLength(2);
    for (const [, args] of notifyCalls) {
      expect(args._type).toBe("system");
      expect(args._link).toBe("cron-failure://42");
      expect(args._title).toContain("notify-training-due-soon-daily");
    }
  });

  it("skips notification when link already exists (dedupe)", async () => {
    const result = await runFailureNotifier({
      failures: [
        {
          runid: 99,
          jobid: 3,
          jobname: "some-job",
          status: "failed",
          start_time: new Date().toISOString(),
          end_time: null,
          return_message: "boom",
        },
      ],
      existingLinks: new Set(["cron-failure://99"]),
      adminIds: ["admin-1"],
    });

    expect(result).toEqual({ sent: 0, skipped: 1 });
    const notifyCalls = supabaseMock.rpc.mock.calls.filter(
      ([fn]) => fn === "notify_user",
    );
    expect(notifyCalls).toHaveLength(0);
  });
});

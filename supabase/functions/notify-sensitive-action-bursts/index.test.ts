// Deno tests for notify-sensitive-action-bursts edge function.
// Validates: alerta dispara apenas quando o mesmo ator executa
// 5+ ações sensíveis em <10 minutos.
import "https://deno.land/std@0.224.0/dotenv/load.ts";
import {
  assertEquals,
  assertExists,
  assert,
} from "https://deno.land/std@0.224.0/assert/mod.ts";

const SUPABASE_URL = Deno.env.get("VITE_SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const FUNCTION_URL = `${SUPABASE_URL}/functions/v1/notify-sensitive-action-bursts`;

const SENSITIVE = [
  "role_granted",
  "role_revoked",
  "feedback_deleted",
  "profile_updated_by_other",
];

interface SeedEvent {
  action: string;
  minutesAgo: number;
  secondsAgo?: number;
}

const createdActorIds: string[] = [];

async function pgRest(
  path: string,
  init: RequestInit & { headers?: Record<string, string> } = {},
): Promise<Response> {
  return await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(init.headers ?? {}),
    },
  });
}

async function seedAuditEvents(actorId: string, events: SeedEvent[]) {
  const rows = events.map((e) => {
    const ms = (e.minutesAgo * 60 + (e.secondsAgo ?? 0)) * 1000;
    return {
      actor_id: actorId,
      actor_email: `fixture-${actorId.slice(0, 8)}@test.local`,
      action: e.action,
      target_table: "user_roles",
      target_id: crypto.randomUUID(),
      target_user_id: crypto.randomUUID(),
      created_at: new Date(Date.now() - ms).toISOString(),
    };
  });
  const res = await pgRest("security_audit_log", {
    method: "POST",
    body: JSON.stringify(rows),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`seed failed: ${res.status} ${txt}`);
  }
  await res.text();
  createdActorIds.push(actorId);
}

async function callFunction(headers: Record<string, string> = {}): Promise<{
  status: number;
  body: { bursts_detected?: number; admins_notified?: number; error?: string };
}> {
  const res = await fetch(FUNCTION_URL, {
    method: "POST",
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      ...headers,
    },
  });
  const text = await res.text();
  let body: Record<string, unknown> = {};
  try {
    body = JSON.parse(text);
  } catch {
    body = { error: text };
  }
  return { status: res.status, body };
}

async function countNotificationsForActor(actorId: string): Promise<number> {
  // Mensagem inclui o actor_id como fallback do nome quando não há profile.
  const url =
    `notifications?type=eq.system&message=ilike.*${actorId}*&select=id`;
  const res = await pgRest(url);
  const rows = (await res.json()) as { id: string }[];
  return rows.length;
}

async function cleanupActor(actorId: string) {
  // Remove audit rows
  await pgRest(`security_audit_log?actor_id=eq.${actorId}`, {
    method: "DELETE",
  }).then((r) => r.text());
  // Remove notifications mentioning this actor
  await pgRest(`notifications?message=ilike.*${actorId}*`, {
    method: "DELETE",
  }).then((r) => r.text());
}

async function cleanupAll() {
  for (const id of createdActorIds) {
    await cleanupActor(id);
  }
  createdActorIds.length = 0;
}

// ---------- Tests ----------

Deno.test("T1: 4 ações em 5min — não dispara (count < 5)", async () => {
  const actor = crypto.randomUUID();
  await seedAuditEvents(actor, [
    { action: "role_granted", minutesAgo: 5 },
    { action: "role_granted", minutesAgo: 4 },
    { action: "role_granted", minutesAgo: 3 },
    { action: "role_granted", minutesAgo: 1 },
  ]);
  const { status, body } = await callFunction();
  assertEquals(status, 200);
  const notifs = await countNotificationsForActor(actor);
  assertEquals(notifs, 0, "não deve criar notificação para count<5");
  assert(typeof body.bursts_detected === "number");
  await cleanupActor(actor);
});

Deno.test("T2: 5 ações variadas em 5min — dispara com link enriquecido", async () => {
  const actor = crypto.randomUUID();
  await seedAuditEvents(actor, [
    { action: "role_granted", minutesAgo: 5 },
    { action: "role_revoked", minutesAgo: 4 },
    { action: "feedback_deleted", minutesAgo: 3 },
    { action: "profile_updated_by_other", minutesAgo: 2 },
    { action: "role_granted", minutesAgo: 1 },
  ]);
  const { status } = await callFunction();
  assertEquals(status, 200);
  const res = await pgRest(
    `notifications?type=eq.system&message=ilike.*${actor}*&select=link,message`,
  );
  const rows = (await res.json()) as { link: string; message: string }[];
  assert(rows.length >= 1, `esperado ≥1 notificação, recebi ${rows.length}`);
  const r = rows[0];
  assert(r.link.includes(`actor=${actor}`), `link deve conter actor=${actor}: ${r.link}`);
  assert(r.link.includes("highlight="), `link deve conter highlight=: ${r.link}`);
  assert(r.link.includes("from=") && r.link.includes("to="), `link deve conter from/to: ${r.link}`);
  assert(r.message.includes("Eventos:"), `mensagem deve conter "Eventos:": ${r.message}`);
  await cleanupActor(actor);
});

Deno.test("T3: 7 ações em 8min — dispara com count=7 na mensagem", async () => {
  const actor = crypto.randomUUID();
  await seedAuditEvents(
    actor,
    Array.from({ length: 7 }, (_, i) => ({
      action: SENSITIVE[i % SENSITIVE.length],
      minutesAgo: 8 - i,
    })),
  );
  const { status } = await callFunction();
  assertEquals(status, 200);
  const res = await pgRest(
    `notifications?type=eq.system&message=ilike.*${actor}*&select=message`,
  );
  const rows = (await res.json()) as { message: string }[];
  assert(rows.length >= 1, "esperava notificação");
  assert(
    rows.some((r) => r.message.includes("7 ações")),
    `mensagem deveria conter "7 ações", recebi: ${JSON.stringify(rows)}`,
  );
  await cleanupActor(actor);
});

Deno.test("T4: 5 ações em 15min (3 fora + 2 dentro) — não dispara", async () => {
  const actor = crypto.randomUUID();
  await seedAuditEvents(actor, [
    { action: "role_granted", minutesAgo: 14 },
    { action: "role_granted", minutesAgo: 13 },
    { action: "role_granted", minutesAgo: 12 },
    { action: "role_granted", minutesAgo: 2 },
    { action: "role_granted", minutesAgo: 1 },
  ]);
  const { status } = await callFunction();
  assertEquals(status, 200);
  const notifs = await countNotificationsForActor(actor);
  assertEquals(notifs, 0, "apenas 2 dentro da janela de 10min");
  await cleanupActor(actor);
});

Deno.test("T5: atores diferentes 3+3 — não dispara", async () => {
  const actorA = crypto.randomUUID();
  const actorB = crypto.randomUUID();
  await seedAuditEvents(actorA, [
    { action: "role_granted", minutesAgo: 5 },
    { action: "role_granted", minutesAgo: 4 },
    { action: "role_granted", minutesAgo: 3 },
  ]);
  await seedAuditEvents(actorB, [
    { action: "role_granted", minutesAgo: 5 },
    { action: "role_granted", minutesAgo: 4 },
    { action: "role_granted", minutesAgo: 3 },
  ]);
  const { status } = await callFunction();
  assertEquals(status, 200);
  assertEquals(await countNotificationsForActor(actorA), 0);
  assertEquals(await countNotificationsForActor(actorB), 0);
  await cleanupActor(actorA);
  await cleanupActor(actorB);
});

Deno.test("T6: 5 ações não-sensíveis — não dispara (whitelist)", async () => {
  const actor = crypto.randomUUID();
  await seedAuditEvents(actor, [
    { action: "something_else", minutesAgo: 5 },
    { action: "something_else", minutesAgo: 4 },
    { action: "something_else", minutesAgo: 3 },
    { action: "something_else", minutesAgo: 2 },
    { action: "something_else", minutesAgo: 1 },
  ]);
  const { status } = await callFunction();
  assertEquals(status, 200);
  assertEquals(await countNotificationsForActor(actor), 0);
  await cleanupActor(actor);
});

Deno.test("T7: 5 ações entre 9min59s e agora — dispara (limite incl.)", async () => {
  const actor = crypto.randomUUID();
  await seedAuditEvents(actor, [
    { action: "role_granted", minutesAgo: 9, secondsAgo: 59 },
    { action: "role_granted", minutesAgo: 8 },
    { action: "role_granted", minutesAgo: 5 },
    { action: "role_granted", minutesAgo: 2 },
    { action: "role_granted", minutesAgo: 0, secondsAgo: 5 },
  ]);
  const { status } = await callFunction();
  assertEquals(status, 200);
  const notifs = await countNotificationsForActor(actor);
  assert(notifs >= 1, "boundary 10min deve ser inclusivo");
  await cleanupActor(actor);
});

Deno.test("T8: 5 ações fora da janela (>10min1s) — não dispara", async () => {
  const actor = crypto.randomUUID();
  await seedAuditEvents(actor, [
    { action: "role_granted", minutesAgo: 11 },
    { action: "role_granted", minutesAgo: 10, secondsAgo: 30 },
    { action: "role_granted", minutesAgo: 10, secondsAgo: 20 },
    { action: "role_granted", minutesAgo: 10, secondsAgo: 10 },
    { action: "role_granted", minutesAgo: 10, secondsAgo: 1 },
  ]);
  const { status } = await callFunction();
  assertEquals(status, 200);
  assertEquals(await countNotificationsForActor(actor), 0);
  await cleanupActor(actor);
});

Deno.test("T9: chamada sem secret — 401", async () => {
  const res = await fetch(FUNCTION_URL, { method: "POST" });
  const body = await res.text();
  assertEquals(res.status, 401);
  assertExists(body);
});

Deno.test("T10: idempotência — 2 execuções <60s não duplicam", async () => {
  const actor = crypto.randomUUID();
  await seedAuditEvents(actor, [
    { action: "role_granted", minutesAgo: 5 },
    { action: "role_granted", minutesAgo: 4 },
    { action: "role_granted", minutesAgo: 3 },
    { action: "role_granted", minutesAgo: 2 },
    { action: "role_granted", minutesAgo: 1 },
  ]);
  const r1 = await callFunction();
  assertEquals(r1.status, 200);
  const after1 = await countNotificationsForActor(actor);
  assert(after1 >= 1, "primeira execução deveria criar ≥1 notificação");
  const r2 = await callFunction();
  assertEquals(r2.status, 200);
  const after2 = await countNotificationsForActor(actor);
  assertEquals(
    after2,
    after1,
    "segunda execução em <60s não deve criar duplicatas (dedupe notify_user)",
  );
  await cleanupActor(actor);
});

async function setSettings(
  threshold: number,
  windowMinutes: number,
  cooldownMinutes: number,
) {
  const res = await pgRest(
    `security_alert_settings?alert_type=eq.sensitive_action_burst`,
    {
      method: "PATCH",
      body: JSON.stringify({
        threshold,
        window_minutes: windowMinutes,
        cooldown_minutes: cooldownMinutes,
      }),
    },
  );
  if (!res.ok) {
    throw new Error(`setSettings failed: ${res.status} ${await res.text()}`);
  }
  await res.text();
}

async function clearCooldown(actorId: string) {
  await pgRest(
    `security_alert_last_fired?actor_id=eq.${actorId}&alert_type=eq.sensitive_action_burst`,
    { method: "DELETE" },
  ).then((r) => r.text());
}

Deno.test("T11: settings com threshold=3 — dispara com 3 ações", async () => {
  await setSettings(3, 10, 30);
  const actor = crypto.randomUUID();
  await seedAuditEvents(actor, [
    { action: "role_granted", minutesAgo: 5 },
    { action: "role_revoked", minutesAgo: 4 },
    { action: "feedback_deleted", minutesAgo: 3 },
  ]);
  const { status } = await callFunction();
  assertEquals(status, 200);
  const notifs = await countNotificationsForActor(actor);
  assert(notifs >= 1, `threshold=3 deveria disparar com 3 ações, recebi ${notifs}`);
  await cleanupActor(actor);
  await clearCooldown(actor);
  await setSettings(5, 10, 30);
});

Deno.test("T12: cooldown=30min bloqueia segunda execução", async () => {
  await setSettings(5, 10, 30);
  const actor = crypto.randomUUID();
  await clearCooldown(actor);
  await seedAuditEvents(actor, [
    { action: "role_granted", minutesAgo: 5 },
    { action: "role_granted", minutesAgo: 4 },
    { action: "role_granted", minutesAgo: 3 },
    { action: "role_granted", minutesAgo: 2 },
    { action: "role_granted", minutesAgo: 1 },
  ]);
  const r1 = await callFunction();
  assertEquals(r1.status, 200);
  const after1 = await countNotificationsForActor(actor);
  assert(after1 >= 1, "primeira execução deveria notificar");

  // Segunda execução imediata: cooldown ativo, sem novas notificações
  const r2 = await callFunction();
  assertEquals(r2.status, 200);
  const after2 = await countNotificationsForActor(actor);
  assertEquals(after2, after1, "cooldown deveria bloquear segunda notificação");

  await cleanupActor(actor);
  await clearCooldown(actor);
});

Deno.test("T13: 7 ações — preview ≤10 IDs e highlight contém todos", async () => {
  await setSettings(5, 10, 30);
  const actor = crypto.randomUUID();
  await clearCooldown(actor);
  await seedAuditEvents(
    actor,
    Array.from({ length: 7 }, (_, i) => ({
      action: SENSITIVE[i % SENSITIVE.length],
      minutesAgo: 8 - i,
    })),
  );
  const { status } = await callFunction();
  assertEquals(status, 200);
  const res = await pgRest(
    `notifications?type=eq.system&message=ilike.*${actor}*&select=link,message&order=created_at.desc&limit=1`,
  );
  const rows = (await res.json()) as { link: string; message: string }[];
  assert(rows.length >= 1, "esperava notificação");
  const r = rows[0];
  assert(!r.message.includes("mais)"), `não deve ter sufixo (+N mais) com 7 IDs: ${r.message}`);
  const m = r.link.match(/highlight=([^&]+)/);
  assert(m, `link deve conter highlight=: ${r.link}`);
  const highlightIds = m![1].split(",");
  assertEquals(highlightIds.length, 7, `highlight deve ter 7 IDs, recebi ${highlightIds.length}`);
  await cleanupActor(actor);
  await clearCooldown(actor);
});

Deno.test("T14: 60 ações — highlight cap em 50, preview com (+50 mais)", async () => {
  await setSettings(5, 60, 30);
  const actor = crypto.randomUUID();
  await clearCooldown(actor);
  await seedAuditEvents(
    actor,
    Array.from({ length: 60 }, (_, i) => ({
      action: SENSITIVE[i % SENSITIVE.length],
      minutesAgo: 0,
      secondsAgo: 60 - i,
    })),
  );
  const { status } = await callFunction();
  assertEquals(status, 200);
  const res = await pgRest(
    `notifications?type=eq.system&message=ilike.*${actor}*&select=link,message&order=created_at.desc&limit=1`,
  );
  const rows = (await res.json()) as { link: string; message: string }[];
  assert(rows.length >= 1, "esperava notificação");
  const r = rows[0];
  assert(r.message.includes("(+50 mais)"), `mensagem deve conter "(+50 mais)": ${r.message}`);
  const m = r.link.match(/highlight=([^&]+)/);
  assert(m, `link deve conter highlight=: ${r.link}`);
  const highlightIds = m![1].split(",");
  assertEquals(highlightIds.length, 50, `highlight deve ter 50 IDs, recebi ${highlightIds.length}`);
  assert(r.link.includes(`actor=${actor}`));
  assert(r.link.includes("from=") && r.link.includes("to="));
  await cleanupActor(actor);
  await clearCooldown(actor);
  await setSettings(5, 10, 30);
});

// Final cleanup garantia (caso algum teste falhe)
Deno.test({
  name: "cleanup",
  fn: cleanupAll,
  sanitizeOps: false,
  sanitizeResources: false,
});

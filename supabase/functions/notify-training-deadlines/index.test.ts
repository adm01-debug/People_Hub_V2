// Deno test for notify-training-deadlines edge function.
// Cenário: cadastra um treinamento com due_date = hoje+3 (D-3),
// simula uma matrícula ativa (status='in_progress') de um aluno SEM gestor,
// dispara a função e valida que EXATAMENTE 1 notificação foi criada
// (apenas o aluno, pois D-3 não dispara para gestor nem admin).
import "https://deno.land/std@0.224.0/dotenv/load.ts";
import {
  assertEquals,
  assert,
} from "https://deno.land/std@0.224.0/assert/mod.ts";

const SUPABASE_URL = Deno.env.get("VITE_SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const FUNCTION_URL = `${SUPABASE_URL}/functions/v1/notify-training-deadlines`;

function todayPlusDaysISO(days: number): string {
  const t = new Date();
  const target = new Date(
    Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() + days),
  );
  return target.toISOString().slice(0, 10);
}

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

async function createAuthUser(): Promise<string> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: "POST",
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: `train-test-${crypto.randomUUID()}@test.local`,
      password: crypto.randomUUID(),
      email_confirm: true,
      user_metadata: { full_name: "Aluno Teste D-3" },
    }),
  });
  const body = await res.json();
  assert(res.ok, `auth user create failed: ${JSON.stringify(body)}`);
  return body.id as string;
}

async function deleteAuthUser(id: string) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${id}`, {
    method: "DELETE",
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
    },
  });
  await res.text();
}

Deno.test(
  "notify-training-deadlines: D-3 cria exatamente 1 notificação para o aluno",
  async () => {
    // 1) Criar aluno (auth user → trigger cria profile)
    const studentId = await createAuthUser();

    // Garante que profile existe e SEM manager (para isolar de notificações
    // ao gestor — D-3 não notifica gestor de qualquer forma).
    await pgRest(`profiles?id=eq.${studentId}`, {
      method: "PATCH",
      body: JSON.stringify({
        full_name: "Aluno Teste D-3",
        manager_id: null,
      }),
    });

    // 2) Criar treinamento com due_date = hoje + 3
    const dueDate = todayPlusDaysISO(3);
    const trainingId = crypto.randomUUID();
    const tRes = await pgRest("trainings", {
      method: "POST",
      body: JSON.stringify({
        id: trainingId,
        title: `Curso Teste D-3 ${trainingId.slice(0, 8)}`,
        type: "course",
        due_date: dueDate,
      }),
    });
    const tBody = await tRes.json();
    assert(tRes.ok, `training insert failed: ${JSON.stringify(tBody)}`);

    // 3) Matrícula ativa
    const enrRes = await pgRest("training_enrollments", {
      method: "POST",
      body: JSON.stringify({
        user_id: studentId,
        training_id: trainingId,
        status: "in_progress",
        progress: 25,
      }),
    });
    const enrBody = await enrRes.json();
    assert(enrRes.ok, `enrollment insert failed: ${JSON.stringify(enrBody)}`);

    // 4) Marca timestamp de corte para contar apenas notificações novas
    const cutoff = new Date().toISOString();

    // 5) Invoca a edge function
    const fnRes = await fetch(FUNCTION_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
      },
      body: "{}",
    });
    const fnBody = await fnRes.json();
    assertEquals(fnRes.status, 200, `fn failed: ${JSON.stringify(fnBody)}`);

    try {
      // 6) Buscar notificações do aluno criadas após o cutoff
      const nRes = await pgRest(
        `notifications?user_id=eq.${studentId}` +
          `&created_at=gte.${encodeURIComponent(cutoff)}` +
          `&select=id,title,message,type,link`,
      );
      const notifs = await nRes.json();
      assert(nRes.ok, `notifs query failed: ${JSON.stringify(notifs)}`);

      assertEquals(
        notifs.length,
        1,
        `Esperava exatamente 1 notificação; recebi ${notifs.length}: ${JSON.stringify(notifs)}`,
      );
      assertEquals(notifs[0].type, "training");
      assert(
        String(notifs[0].title).includes("3 dias"),
        `Título inesperado: ${notifs[0].title}`,
      );
    } finally {
      // Cleanup: notifications → enrollment → training → profile/user
      await pgRest(`notifications?user_id=eq.${studentId}`, {
        method: "DELETE",
      }).then((r) => r.text());
      await pgRest(
        `training_enrollments?training_id=eq.${trainingId}`,
        { method: "DELETE" },
      ).then((r) => r.text());
      await pgRest(`trainings?id=eq.${trainingId}`, {
        method: "DELETE",
      }).then((r) => r.text());
      await deleteAuthUser(studentId);
    }
  },
);

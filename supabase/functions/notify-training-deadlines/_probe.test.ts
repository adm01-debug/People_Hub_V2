import "https://deno.land/std@0.224.0/dotenv/load.ts";
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const URL_ = Deno.env.get("VITE_SUPABASE_URL")!;
Deno.test("auth probe", async () => {
  const r = await fetch(`${URL_}/functions/v1/notify-training-deadlines`, {
    method: "POST",
    headers: { Authorization: `Bearer ${SR}`, "Content-Type": "application/json" },
    body: "{}",
  });
  const body = await r.text();
  console.log("status", r.status, "body", body.slice(0, 300));
});

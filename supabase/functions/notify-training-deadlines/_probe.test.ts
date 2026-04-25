import "https://deno.land/std@0.224.0/dotenv/load.ts";
Deno.test("env probe", () => {
  const keys = ["SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_ANON_KEY", "SUPABASE_URL", "VITE_SUPABASE_URL", "VITE_SUPABASE_PUBLISHABLE_KEY", "CRON_SECRET"];
  for (const k of keys) {
    const v = Deno.env.get(k);
    console.log(k, v ? `set(len=${v.length})` : "MISSING");
  }
});

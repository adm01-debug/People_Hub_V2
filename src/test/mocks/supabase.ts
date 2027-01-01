import { vi } from "vitest";

/**
 * Minimal Supabase client mock. Every query-builder method returns the same
 * proxy and is also thenable, resolving to `{ data: [], error: null }`.
 */
function makeBuilder() {
  const result = { data: [] as unknown[], error: null as null };
  /* eslint-disable @typescript-eslint/no-explicit-any, prefer-const */
  let proxy: any;
  const handler: ProxyHandler<Record<string, unknown>> = {
    get(target, prop: string) {
      if (prop === "then") {
        return (resolve: (v: typeof result) => unknown) => Promise.resolve(result).then(resolve);
      }
      if (prop === "maybeSingle" || prop === "single") {
        return () => Promise.resolve({ data: null, error: null });
      }
      if (prop === "csv") return () => Promise.resolve({ data: "", error: null });
      if (!(prop in target)) {
        target[prop] = (..._args: unknown[]) => proxy;
      }
      return target[prop];
    },
  };
  proxy = new Proxy({}, handler);
  /* eslint-enable @typescript-eslint/no-explicit-any, prefer-const */
  return proxy;
}

const channel = {
  on: vi.fn().mockReturnThis(),
  subscribe: vi.fn().mockReturnValue({ unsubscribe: vi.fn() }),
  unsubscribe: vi.fn(),
};

export const supabaseMock = {
  from: vi.fn(() => makeBuilder()),
  rpc: vi.fn(() => Promise.resolve({ data: [], error: null })),
  channel: vi.fn(() => channel),
  removeChannel: vi.fn(),
  auth: {
    getSession: vi.fn(() => Promise.resolve({ data: { session: null }, error: null })),
    onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
    signOut: vi.fn(() => Promise.resolve({ error: null })),
    signInWithPassword: vi.fn(() => Promise.resolve({ data: { session: null, user: null }, error: null })),
    signUp: vi.fn(() => Promise.resolve({ data: { session: null, user: null }, error: null })),
  },
  storage: {
    from: vi.fn(() => ({
      upload: vi.fn(() => Promise.resolve({ data: null, error: null })),
      getPublicUrl: vi.fn(() => ({ data: { publicUrl: "" } })),
      createSignedUrl: vi.fn(() => Promise.resolve({ data: { signedUrl: "" }, error: null })),
      remove: vi.fn(() => Promise.resolve({ data: [], error: null })),
    })),
  },
  functions: {
    invoke: vi.fn(() => Promise.resolve({ data: null, error: null })),
  },
};

vi.mock("@/integrations/supabase/client", () => ({
  supabase: supabaseMock,
}));

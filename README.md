# RH360 — Ecossistema de Gestão de Pessoas

Plataforma de gestão de pessoas (avaliações, metas/OKRs, 1:1s, PDI, treinamentos, clima, ponto) construída em React + Vite + TypeScript sobre Supabase (Postgres + Auth + Edge Functions + Realtime).

Referências técnicas: veja `docs/architecture.md`, os ADRs em `docs/adr/` e o runbook em `docs/runbook-restore.md`.


## Project info

**URL**: https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID


## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Configure the environment variables (names only in .env.example, no values).
# Copy .env.example to .env and fill in your Supabase project values.
cp .env.example .env

# Step 5: Start the development server with auto-reloading and an instant preview.
npm run dev
```

Environment variables: see [`.env.example`](.env.example) for the full list of
names (nothing prefilled). `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`
are required; `VITE_LOG_LEVEL` is optional. `VITE_SUPABASE_PROJECT_ID` is not
read by the code in this repository.

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## Accessibility — LiveAnnouncer contract

All screen-reader announcements go through the global `<LiveAnnouncer/>`
provider mounted at the app root. It renders two portaled aria-live regions on
`document.body`:

- `role="status"` `aria-live="polite"` — non-urgent updates
- `role="alert"`  `aria-live="assertive"` — errors and mutation confirmations

Consume it via the typed hooks in `src/hooks/useAnnounce.ts`. All hooks are
**no-op outside the provider** (safe in unit tests / storybook).

| Hook | Channel | Default delay | Use for |
|---|---|---|---|
| `useAnnounce()` | caller chooses | 0 ms | Generic / non-mutation (filters, navigation, milestones). Default priority `"polite"`. |
| `useAnnounceError()` | assertive | 0 ms | Any failed mutation or validation error. Errors interrupt SR speech. |
| `useAnnounceSuccess()` | assertive | **120 ms** (opt.) | Successful mutations (CRUD on backend). The 120 ms gap lets the toast commit first so NVDA/JAWS perceive the live-region update as a fresh event. |

`announceSuccess(message, delayMs?)` accepts an optional delay:

- `delayMs` defaults to `120`
- pass `0` to fire immediately (tests, or when no toast follows)
- pass a larger value when the UI needs more time to settle (large list re-renders, dialog close animations)

### Mutation pattern (canonical reference)

The reference implementation is [`src/hooks/usePDIMutations.ts`](src/hooks/usePDIMutations.ts).
Every mutation handler follows the same structure:

```ts
const { error } = await supabase.from("table").insert({ ... });
if (error) {
  toast({ title: "Erro ao criar X", description: error.message, variant: "destructive" });
  announceError("Erro ao criar X");
  return false;
}
toast({ title: "X criado!" });
announceSuccess("X criado");
return true;
```

Message convention: **"Entidade qualificada + particípio passado"** (e.g.
`"Plano PDI concluído"`, `"Treinamento concluído com sucesso"`). Avoid
generic strings like `"Item criado"` — they are ambiguous when several
mutations run in parallel.

See [`docs/a11y-assertive-announces.md`](docs/a11y-assertive-announces.md) for
the full contract: when to announce, message format, required regression
tests (success + error + delay), and code-review checklist.


## Routing — React Router v7 future flags

The app already opts into the React Router v7 future flags
**`v7_startTransition`** and **`v7_relativeSplatPath`** so that tests and
production share the exact same router behavior, and so the eventual upgrade
to v7 is a no-op for the app code.

- **Single source of truth**: `src/lib/routerFutureFlags.ts` exports the
  constant `ROUTER_FUTURE_FLAGS`.
- **Production**: `src/components/router/AppRouter.tsx` is the only place
  that instantiates `<BrowserRouter>`. `App.tsx` consumes `<AppRouter>`.
  **Never** add another `BrowserRouter` — always reuse `AppRouter` so the
  flags stay in sync.
- **Tests**: `renderWithProviders` and every `MemoryRouter` in
  `src/test/regressions/` apply `future={ROUTER_FUTURE_FLAGS}`. The smoke
  test `src/test/regressions/routes-smoke.test.tsx` fails the build if any
  route emits the `"React Router Future Flag"` warning.

### What this changes for routes that use `path="algo/*"`

These splat routes are the ones to double-check when migrating to v7
(behavior is already aligned today, but keep this list handy):

- `/avaliacao/*`, `/metas/*`, `/feedback/*`, `/one-on-one/*`, `/clima/*`,
  `/treinamentos/*`, `/configuracoes/*`, `/pdi` (+ `/pdi/employee/:employeeId`).

With `v7_relativeSplatPath` on, **relative** `<Link to="..">` and
`useResolvedPath("..")` inside these trees resolve from the splat segment
(not from the full parent path). Absolute links (`to="/dashboard"`) are
unaffected.

With `v7_startTransition` on, navigation state updates run inside
`React.startTransition`. Side effects that need to fire **outside** the
transition (focus management, `aria-live` announcements with
`delayMs === 0`) should keep using the existing `useAnnounce*` defaults
(120 ms for success), which already cover this window.

Full migration notes and the list of v7 flags **not** yet enabled live in
[`CHANGELOG.md`](CHANGELOG.md) under "React Router v7 future flags".


## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)

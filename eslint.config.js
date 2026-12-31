import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist"] },
  // Os scripts de automacao (scripts/**/*.mjs, ~3.000 linhas) eram varridos sem nenhuma regra:
  // o unico bloco com `extends` tinha `files: ["**/*.{ts,tsx}"]`, entao divida nova em .mjs
  // entrava livre no gate que esses mesmos scripts criam.
  {
    extends: [js.configs.recommended],
    files: ["**/*.mjs"],
    languageOptions: { ecmaVersion: 2023, sourceType: "module", globals: globals.node },
  },
  {
    // Funcoes de servidor (supabase/functions/**, Deno) tem bloco proprio abaixo: rodam em Deno, nao
    // no navegador, e nao usam React. Sem esta exclusao elas eram analisadas com `globals.browser`
    // e sem `Deno`, entao `Deno.env`/`Deno.serve` nem eram reconhecidos como globais.
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    ignores: ["supabase/functions/**"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "@typescript-eslint/no-unused-vars": "off",
      "no-restricted-syntax": [
        "error",
        {
          selector: "ExportNamedDeclaration[source.value='recharts'] ExportSpecifier[exported.name=/^(PolarAngleAxis|PolarRadiusAxis|XAxis|YAxis)$/]",
          message: "Do not re-export Recharts axes (PolarAngleAxis/PolarRadiusAxis/XAxis/YAxis) from recharts-fixes — wrapping them in forwardRef breaks type identity and causes 'Specifying a(n) angleAxisId requires a corresponding angleAxisId on the targeted graphical component Radar'. Import these axes directly from 'recharts'.",
        },
        {
          selector: "VariableDeclarator[id.name=/^(PolarAngleAxis|PolarRadiusAxis|XAxis|YAxis)$/] CallExpression[callee.name='forwardRef']",
          message: "Do not wrap Recharts axes in forwardRef — parents (e.g. <Radar>) locate axes by type identity. Use them directly from 'recharts'.",
        },
        {
          selector: "ExportNamedDeclaration[source.value='@/components/charts/recharts-fixes'] ExportSpecifier[exported.name=/^(PolarAngleAxis|PolarRadiusAxis|XAxis|YAxis)$/]",
          message: "Não re-exporte eixos do Recharts (PolarAngleAxis/PolarRadiusAxis/XAxis/YAxis) a partir de '@/components/charts/recharts-fixes'. Importe direto de 'recharts' — wrappers quebram a identidade de tipo e causam invariant no <Radar>.",
        },
        {
          selector: "ExportAllDeclaration[source.value='@/components/charts/recharts-fixes']",
          message: "Não use `export * from '@/components/charts/recharts-fixes'` — pode propagar wrappers de eixos sem querer. Importe nomes específicos (CartesianGrid/PolarGrid) explicitamente.",
        },
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=1] > MemberExpression.arguments[property.name=/^(start_date|end_date|due_date)$/]",
          message: "Não use `new Date(x.start_date|end_date|due_date)` — colunas Postgres `date` (YYYY-MM-DD) sofrem shift de fuso. Use `parseLocalDate(x.start_date)` de `@/lib/dates`.",
        },
        {
          selector: "MemberExpression[property.name='slice'][object.callee.property.name=/(toISOString|toJSON)/][object.callee.object.type='NewExpression'][object.callee.object.callee.name='Date']",
          message: "Não corte data em UTC à mão (`new Date(...).toISOString().slice(0, 10)`). Entre 21h e meia-noite no horário de Brasília o dia UTC já virou e o arquivo/limite sai com a data de amanhã. Use `toLocalDateString(...)` de `@/lib/dates`.",
        },
      ],
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "recharts",
              importNames: ["CartesianGrid", "PolarGrid"],
              message: "Import CartesianGrid/PolarGrid from '@/components/charts/recharts-fixes' instead — the wrappers silence the React 'Function components cannot be given refs' warning. Axes (XAxis/YAxis/PolarAngleAxis/PolarRadiusAxis) must still be imported directly from 'recharts'.",
            },
            {
              name: "@/components/charts/recharts-fixes",
              importNames: ["PolarAngleAxis", "PolarRadiusAxis", "XAxis", "YAxis"],
              message: "recharts-fixes NÃO deve exportar eixos. Importe PolarAngleAxis/PolarRadiusAxis/XAxis/YAxis direto de 'recharts' — wrappers (forwardRef) quebram a identidade de tipo e causam 'Specifying a(n) angleAxisId requires a corresponding angleAxisId on the targeted graphical component Radar'.",
            },
          ],
          patterns: [
            {
              group: [
                "@/components/layout/global-search/*",
                "!@/components/layout/global-search/__tests__/*",
              ],
              message:
                "Importe a partir do barrel '@/components/layout/global-search' (index.ts) em vez de arquivos internos. Se algo necessário não está exportado, adicione ao barrel. Imports relativos dentro de global-search/ continuam permitidos.",
            },
          ],
        },
      ],
    },
  },
  {
    // Funcoes de servidor (Supabase Edge Functions): rodam em Deno, fora do navegador.
    // `globals` (15.15.0) nao traz o conjunto do Deno; entao declara-se aqui, na versao, o que as
    // funcoes deste repositorio usam (Deno.env, Deno.serve, Deno.test). `es2022`/`es2023` cobrem
    // `Response`, `ReadableStream` etc.; `node` cobre `process` do Node em codigo compartilhado.
    // Regras recomendadas de TS sim, de React nao (react-hooks/react-refresh e as regras de
    // recharts/data de navegador ficam so no bloco de `src`).
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["supabase/functions/**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: "module",
      globals: {
        ...globals.es2023,
        ...globals.node,
        Deno: "readonly",
      },
    },
    rules: {
      // `no-undef` do ESLint nao entende tipos do TS (`Request`, `Deno`): o TS ja cobre nomes.
      "no-undef": "off",
    },
  },

  {
    // recharts-fixes.tsx itself MUST import the originals from 'recharts' to wrap them.
    files: ["src/components/charts/recharts-fixes.tsx"],
    rules: {
      "no-restricted-imports": "off",
      "no-restricted-syntax": [
        "error",
        {
          selector: "ExportNamedDeclaration ExportSpecifier[exported.name=/^(PolarAngleAxis|PolarRadiusAxis|XAxis|YAxis)$/]",
          message: "recharts-fixes must NEVER export Recharts axes. See file JSDoc.",
        },
        {
          selector: "VariableDeclarator[id.name=/^(PolarAngleAxis|PolarRadiusAxis|XAxis|YAxis)$/]",
          message: "recharts-fixes must NEVER define wrappers for Recharts axes. See file JSDoc.",
        },
        {
          selector: "ImportDeclaration[source.value='recharts'] ImportSpecifier[imported.name=/^(PolarAngleAxis|PolarRadiusAxis|XAxis|YAxis)$/]",
          message: "recharts-fixes must NEVER import Recharts axes — there is no valid reason to have them here, and importing tempts wrapping. Axes must be used directly from 'recharts' at the call site.",
        },
      ],
    },
  },
  {
    // Canonical date helpers — implementação dos parsers. Isenta só a regra de
    // `new Date(...date)`; a de corte de data em UTC continua valendo aqui.
    files: ["src/lib/dates.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "MemberExpression[property.name='slice'][object.callee.property.name=/(toISOString|toJSON)/][object.callee.object.type='NewExpression'][object.callee.object.callee.name='Date']",
          message: "Não corte data em UTC à mão. Use `toLocalDateString(...)`.",
        },
      ],
    },
  },
  {
    // Testes montam datas esperadas de propósito (ex.: provar o comportamento em UTC), por isso
    // ficam isentos da regra de corte de data em UTC.
    files: ["src/**/*.test.{ts,tsx}", "src/**/__tests__/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "ExportNamedDeclaration[source.value='recharts'] ExportSpecifier[exported.name=/^(PolarAngleAxis|PolarRadiusAxis|XAxis|YAxis)$/]",
          message: "Do not re-export Recharts axes from recharts-fixes. Import them directly from 'recharts'.",
        },
      ],
    },
  },
  {
    // Files INSIDE global-search/ legitimately use relative './X' imports between siblings
    // and the barrel itself re-exports from './*'. Exempt them from the deep-import ban.
    files: ["src/components/layout/global-search/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": "off",
    },
  },
);

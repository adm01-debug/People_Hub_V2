import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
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
          selector: "NewExpression[callee.name='Date'][arguments.length=1] > MemberExpression.arguments[property.name=/^(start_date|end_date|due_date)$/]",
          message: "Não use `new Date(x.start_date|end_date|due_date)` — colunas Postgres `date` (YYYY-MM-DD) sofrem shift de fuso. Use `parseLocalDate(x.start_date)` de `@/lib/dates`.",
        },
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=1] > MemberExpression.arguments[computed=true][property.value=/^(start_date|end_date|due_date)$/]",
          message: "Não use `new Date(x[\"start_date\"|\"end_date\"|\"due_date\"])` — colunas Postgres `date` (YYYY-MM-DD) sofrem shift de fuso. Use `parseLocalDate(...)` de `@/lib/dates`.",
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
          ],
        },
      ],
    },
  },
  {
    // recharts-fixes.tsx itself MUST import the originals from 'recharts' to wrap them.
    files: ["src/components/charts/recharts-fixes.tsx"],
    rules: {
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
      ],
    },
  },
  {
    // Canonical date helpers — implementação dos parsers, isenta da regra de `new Date(...date)`.
    files: ["src/lib/dates.ts"],
    rules: {
      "no-restricted-syntax": "off",
    },
  },
);

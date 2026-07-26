import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/**
 * Guardas de arquitetura ("lint semântico").
 *
 * Estas regras já foram violadas e corrigidas no passado; o teste existe para
 * impedir regressão silenciosa. Cada guarda falha apontando arquivo:linha,
 * para que o autor da mudança saiba exatamente o que corrigir.
 */

const SRC = join(process.cwd(), "src");

/** Diretórios ignorados globalmente (código gerado ou primitivos shadcn). */
const IGNORED_DIRS = new Set(["node_modules", "__snapshots__"]);

interface SourceFile {
  path: string;
  lines: string[];
}

function collect(dir: string, acc: SourceFile[] = []): SourceFile[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (!IGNORED_DIRS.has(entry)) collect(full, acc);
      continue;
    }
    if (!/\.(ts|tsx)$/.test(entry)) continue;
    acc.push({ path: relative(process.cwd(), full), lines: readFileSync(full, "utf8").split("\n") });
  }
  return acc;
}

const FILES = collect(SRC);

function scan(
  predicate: (line: string) => boolean,
  options: { skip?: (path: string) => boolean } = {},
): string[] {
  const hits: string[] = [];
  for (const file of FILES) {
    if (options.skip?.(file.path)) continue;
    file.lines.forEach((line, i) => {
      if (predicate(line)) hits.push(`${file.path}:${i + 1} → ${line.trim().slice(0, 120)}`);
    });
  }
  return hits;
}

const isUiPrimitive = (p: string) => p.includes("components/ui/");
const isTest = (p: string) => /\.test\.tsx?$/.test(p) || p.includes("src/test/");

describe("Guardas de arquitetura", () => {
  it("não usa utilitários de cor hard-coded fora dos primitivos shadcn", () => {
    // Tokens semânticos garantem dark mode e temas de acessibilidade.
    const HARDCODED =
      /className="[^"]*\b(bg|text|border)-(white|black|(red|blue|green|gray|slate|zinc|neutral|purple|indigo|violet|yellow|orange|pink|teal|cyan|emerald|amber|lime|rose|sky|fuchsia)-\d{2,3})\b/;
    const hits = scan((l) => HARDCODED.test(l), {
      skip: (p) => isUiPrimitive(p) || isTest(p),
    });
    expect(hits, `Use tokens semânticos (bg-primary, text-success...):\n${hits.join("\n")}`).toEqual(
      [],
    );
  });

  it("não importa @radix-ui/react-select (banido em favor de NativeSelect)", () => {
    const hits = scan((l) => l.includes("@radix-ui/react-select"), { skip: isTest });
    expect(hits, `Use NativeSelect de @/components/ui/native-select:\n${hits.join("\n")}`).toEqual(
      [],
    );
  });

  it("não faz INSERT direto na tabela notifications", () => {
    // Notificações devem passar por createNotification → RPC notify_user,
    // que aplica rate limit e preferências do usuário.
    const hits: string[] = [];
    for (const file of FILES) {
      if (isTest(file.path)) continue;
      const src = file.lines.join("\n");
      if (/from\(\s*["']notifications["']\s*\)\s*[\s\S]{0,40}?\.insert\(/.test(src)) {
        hits.push(file.path);
      }
    }
    expect(hits, `Use createNotification de @/hooks/useNotifications:\n${hits.join("\n")}`).toEqual(
      [],
    );
  });

  it("não gera CSV manualmente — usa o utilitário central @/lib/csv", () => {
    const hits = scan(
      (l) => l.includes("text/csv") || l.includes("\\uFEFF"),
      { skip: (p) => p.endsWith("src/lib/csv.ts") || isTest(p) },
    );
    expect(hits, `Use buildCsv/downloadCsv de @/lib/csv:\n${hits.join("\n")}`).toEqual([]);
  });
});

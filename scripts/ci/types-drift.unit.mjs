import test from 'node:test';
import assert from 'node:assert/strict';
import { extrairBloco, extrairPublic, lerTypes, lerContexto, comparar, relatorio } from './types-drift.mjs';

const TYPES = `export type Json = string

export type Database = {
  public: {
    Tables: {
      absences: {
        Row: { id: string }
      }
      profiles: {
        Row: { id: string }
      }
    }
    Views: {
      v_headcount: {
        Row: { total: number }
      }
    }
    Functions: {
      is_admin: {
        Args: { uid: string }
      }
    }
    Enums: {
      pdi_status: "draft" | "active"
      survey_status: "draft" | "closed"
    }
  }
}

export const Constants = {
  public: {
    Enums: {
      pdi_status: ["draft", "active"],
      survey_status: ["draft", "closed"],
    },
  },
} as const
`;

/** Contexto so de migrations: e o que o workflow gera (worktree sem o types.ts). */
const ctxLimpo = (schema) =>
  lerContexto({ schema: { types_file: '', functions: { is_admin: {} }, ...schema } });

test('lerTypes separa tabelas, views e enums do bloco public', () => {
  const t = lerTypes(TYPES);
  assert.deepEqual([...t.tables].sort(), ['absences', 'profiles']);
  assert.deepEqual([...t.views], ['v_headcount']);
  assert.deepEqual([...t.enums].sort(), ['pdi_status', 'survey_status']);
});

test('extrairBloco nao vaza para o bloco seguinte', () => {
  assert.ok(!extrairBloco(TYPES, 'Tables').includes('v_headcount'));
  assert.equal(extrairBloco(TYPES, 'Inexistente'), '');
});

test('sem drift quando migrations e types coincidem (view conta como relacao)', () => {
  const migrations = ctxLimpo({
    tables: { absences: {}, profiles: {} },
    views: { v_headcount: {} },
    enums: { pdi_status: ['draft', 'active'], survey_status: ['draft', 'closed'] },
  });
  assert.deepEqual(relatorio(comparar(migrations, lerTypes(TYPES))), []);
});

test('acusa tabela nova nas migrations e tabela sobrando no types.ts', () => {
  const migrations = ctxLimpo({
    tables: { absences: {}, feedbacks: {} },
    views: { v_headcount: {} },
    enums: { pdi_status: ['draft', 'active'], survey_status: ['draft', 'closed'] },
  });
  const linhas = relatorio(comparar(migrations, lerTypes(TYPES)));
  assert.equal(linhas.length, 2);
  assert.match(linhas[0], /ausente no types\.ts \(regerar os tipos\): feedbacks/);
  assert.match(linhas[1], /ausente nas migrations .*: profiles/);
});

test('acusa enum divergente nos dois sentidos', () => {
  const migrations = ctxLimpo({
    tables: { absences: {}, profiles: {} },
    views: { v_headcount: {} },
    enums: { pdi_status: ['draft', 'active'], evaluation_type: ['self'] },
  });
  const linhas = relatorio(comparar(migrations, lerTypes(TYPES)));
  assert.deepEqual(linhas.map((l) => l.split(': ')[1]), ['evaluation_type', 'survey_status']);
});

test('context.json sem schema falha com mensagem acionavel', () => {
  assert.throws(() => lerContexto({}), /rode scripts\/regras_negocio\/generate\.py/);
});

test('schema sem enums nao quebra a comparacao', () => {
  const migrations = ctxLimpo({ tables: { absences: {} } });
  assert.equal(migrations.enums.size, 0);
  assert.ok(relatorio(comparar(migrations, lerTypes(TYPES))).length > 0);
});

test('recusa context.json gerado com o types.ts visivel (seria comparacao circular)', () => {
  assert.throws(
    () => lerContexto({ schema: { types_file: 'src/integrations/supabase/types.ts', tables: {}, enums: {} } }),
    /contaminado/,
  );
});

test('tabela semeada pelo types.ts nao conta como lado migrations', () => {
  const migrations = ctxLimpo({
    tables: { absences: { origin: 'migration' }, profiles: { origin: 'types.ts' } },
    views: { v_headcount: {} },
    enums: { pdi_status: ['draft', 'active'], survey_status: ['draft', 'closed'] },
  });
  const linhas = relatorio(comparar(migrations, lerTypes(TYPES)));
  assert.equal(linhas.length, 1);
  assert.match(linhas[0], /ausente nas migrations .*: profiles/);
});

test('view das migrations entra pela chave views, nao por tables', () => {
  const semViews = ctxLimpo({ tables: { absences: {}, profiles: {} }, enums: { pdi_status: ['draft', 'active'], survey_status: ['draft', 'closed'] } });
  assert.match(relatorio(comparar(semViews, lerTypes(TYPES)))[0], /ausente nas migrations .*: v_headcount/);
});

test('bloco de outro schema antes de public nao e lido como public', () => {
  const comOutroSchema = TYPES.replace(
    '  public: {',
    '  graphql_public: {\n    Tables: {\n      lixo: {\n        Row: { id: string }\n      }\n    }\n  }\n  public: {',
  );
  const t = lerTypes(comOutroSchema);
  assert.equal(t.tables.has('lixo'), false);
  assert.deepEqual([...t.tables].sort(), ['absences', 'profiles']);
});

test('Enums do export const Constants nao substitui o Enums do Database', () => {
  const semEnumsNoDatabase = TYPES.replace(/\n    Enums: \{\n      pdi_status[\s\S]*?\n    \}/, '');
  assert.equal(lerTypes(semEnumsNoDatabase).enums.size, 0);
  const migrations = ctxLimpo({ tables: { absences: {}, profiles: {} }, views: { v_headcount: {} }, enums: { pdi_status: ['draft', 'active'] } });
  assert.match(relatorio(comparar(migrations, lerTypes(semEnumsNoDatabase)))[0], /ausente no types\.ts: pdi_status/);
});

test('nome entre aspas e nome acentuado sao reconhecidos', () => {
  const comQuoted = TYPES.replace('      profiles: {', '      "folha-pagamento": {\n        Row: { id: string }\n      }\n      avaliação_anual: {\n        Row: { id: string }\n      }\n      profiles: {');
  const t = lerTypes(comQuoted);
  assert.equal(t.tables.has('folha-pagamento'), true);
  assert.equal(t.tables.has('avaliação_anual'), true);
});

test('extrairPublic devolve vazio quando nao ha schema public', () => {
  assert.equal(extrairPublic('export type Database = {\n  storage: {\n    Tables: {}\n  }\n}\n'), '');
});

test('acusa valor de enum presente nas migrations e ausente no types.ts', () => {
  const migrations = ctxLimpo({
    tables: { absences: {}, profiles: {} },
    views: { v_headcount: {} },
    enums: { pdi_status: ['draft', 'active', 'arquivado'], survey_status: ['draft', 'closed'] },
  });
  const linhas = relatorio(comparar(migrations, lerTypes(TYPES)));
  assert.equal(linhas.length, 1);
  assert.match(linhas[0], /valores diferentes.*pdi_status \(migrations: active\|arquivado\|draft \/ types\.ts: active\|draft\)/);
});

test('acusa RPC tipada que nao existe nas migrations, e ignora a direcao inversa (triggers)', () => {
  const comRpcFantasma = TYPES.replace('      is_admin: {', '      rpc_fantasma: {\n        Args: { x: string }\n      }\n      is_admin: {');
  const migrations = ctxLimpo({
    tables: { absences: {}, profiles: {} },
    views: { v_headcount: {} },
    enums: { pdi_status: ['draft', 'active'], survey_status: ['draft', 'closed'] },
    // audit_feedback_delete e funcao de trigger: existe na migration e nunca no types.ts
    functions: { is_admin: {}, audit_feedback_delete: {} },
  });
  assert.deepEqual(relatorio(comparar(migrations, lerTypes(TYPES))), []);
  const linhas = relatorio(comparar(migrations, lerTypes(comRpcFantasma)));
  assert.equal(linhas.length, 1);
  assert.match(linhas[0], /funcao \(RPC\) no types\.ts e ausente nas migrations: rpc_fantasma/);
});

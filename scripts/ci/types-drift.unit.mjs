import test from 'node:test';
import assert from 'node:assert/strict';
import { extrairBloco, lerTypes, lerContexto, comparar, relatorio } from './types-drift.mjs';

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
`;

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
  const migrations = lerContexto({
    schema: {
      tables: { absences: {}, profiles: {}, v_headcount: {} },
      enums: { pdi_status: {}, survey_status: {} },
    },
  });
  assert.deepEqual(relatorio(comparar(migrations, lerTypes(TYPES))), []);
});

test('acusa tabela nova nas migrations e tabela sobrando no types.ts', () => {
  const migrations = lerContexto({
    schema: { tables: { absences: {}, v_headcount: {}, feedbacks: {} }, enums: { pdi_status: {}, survey_status: {} } },
  });
  const linhas = relatorio(comparar(migrations, lerTypes(TYPES)));
  assert.equal(linhas.length, 2);
  assert.match(linhas[0], /ausente no types\.ts \(regerar os tipos\): feedbacks/);
  assert.match(linhas[1], /ausente nas migrations .*: profiles/);
});

test('acusa enum divergente nos dois sentidos', () => {
  const migrations = lerContexto({
    schema: {
      tables: { absences: {}, profiles: {}, v_headcount: {} },
      enums: { pdi_status: {}, evaluation_type: {} },
    },
  });
  const linhas = relatorio(comparar(migrations, lerTypes(TYPES)));
  assert.deepEqual(linhas.map((l) => l.split(': ')[1]), ['evaluation_type', 'survey_status']);
});

test('context.json sem schema falha com mensagem acionavel', () => {
  assert.throws(() => lerContexto({}), /rode scripts\/regras_negocio\/generate\.py/);
});

test('schema sem enums nao quebra a comparacao', () => {
  const migrations = lerContexto({ schema: { tables: { absences: {} } } });
  assert.equal(migrations.enums.size, 0);
  assert.ok(relatorio(comparar(migrations, lerTypes(TYPES))).length > 0);
});

export type AuditChange =
  | { kind: "added"; key: string; label: string; newValue: unknown }
  | { kind: "removed"; key: string; label: string; oldValue: unknown }
  | { kind: "changed"; key: string; label: string; oldValue: unknown; newValue: unknown };

const FIELD_LABELS: Record<string, string> = {
  role: "Papel",
  user_id: "Usuário",
  is_public: "Público",
  message: "Mensagem",
  type: "Tipo",
  full_name: "Nome",
  email: "E-mail",
  manager_id: "Gestor",
  job_title: "Cargo",
  department: "Departamento",
  avatar_url: "Avatar",
  from_id: "De",
  to_id: "Para",
  created_at: "Criado em",
  updated_at: "Atualizado em",
  id: "ID",
  title: "Título",
  progress: "Progresso",
  status: "Status",
  description: "Descrição",
  period: "Período",
  owner_id: "Responsável",
  company_id: "Empresa",
};

export function getFieldLabel(key: string): string {
  return FIELD_LABELS[key] ?? key;
}

export function isKnownLabel(key: string): boolean {
  return key in FIELD_LABELS;
}

function truncate(s: string, max = 80): string {
  if (s.length <= max) return s;
  return s.slice(0, max - 1) + "…";
}

export function formatAuditValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "Sim" : "Não";
  if (typeof value === "number") return String(value);
  if (typeof value === "string") return truncate(`"${value}"`);
  try {
    return truncate(JSON.stringify(value));
  } catch {
    return "[valor não serializável]";
  }
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function equalJSON(a: unknown, b: unknown): boolean {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

export function diffAuditPayload(oldData: unknown, newData: unknown): AuditChange[] {
  if (equalJSON(oldData, newData)) return [];

  const oldIsObj = isPlainObject(oldData);
  const newIsObj = isPlainObject(newData);

  // If neither side is a plain object, treat as a single root-level change.
  if (!oldIsObj && !newIsObj) {
    if (oldData == null && newData != null) {
      return [{ kind: "added", key: "_root", label: "Valor", newValue: newData }];
    }
    if (newData == null && oldData != null) {
      return [{ kind: "removed", key: "_root", label: "Valor", oldValue: oldData }];
    }
    return [
      { kind: "changed", key: "_root", label: "Valor", oldValue: oldData, newValue: newData },
    ];
  }

  const oldObj: Record<string, unknown> = oldIsObj ? (oldData as Record<string, unknown>) : {};
  const newObj: Record<string, unknown> = newIsObj ? (newData as Record<string, unknown>) : {};

  const keys = Array.from(new Set([...Object.keys(oldObj), ...Object.keys(newObj)])).sort();
  const changes: AuditChange[] = [];

  for (const key of keys) {
    const inOld = key in oldObj;
    const inNew = key in newObj;
    const oldValue = oldObj[key];
    const newValue = newObj[key];
    const label = getFieldLabel(key);

    if (inOld && !inNew) {
      changes.push({ kind: "removed", key, label, oldValue });
    } else if (!inOld && inNew) {
      changes.push({ kind: "added", key, label, newValue });
    } else if (!equalJSON(oldValue, newValue)) {
      changes.push({ kind: "changed", key, label, oldValue, newValue });
    }
  }

  return changes;
}

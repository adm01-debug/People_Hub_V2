import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import { Trash2, Plus, Calendar } from "lucide-react";
import type { OneOnOneAction } from "@/hooks/oneonone.types";
import { formatLocalDateBR } from "@/lib/dates";

interface Props {
  actions: OneOnOneAction[];
  onAdd: (payload: { title: string; due_date?: string | null }) => void | Promise<void>;
  onToggle: (id: string, completed: boolean) => void | Promise<void>;
  onDelete: (id: string) => void | Promise<void>;
  disabled?: boolean;
}

export function ActionsList({ actions, onAdd, onToggle, onDelete, disabled }: Props) {
  const [title, setTitle] = useState("");
  const [due, setDue] = useState<Date | undefined>(undefined);

  const submit = async () => {
    if (!title.trim()) return;
    const dueStr = due
      ? `${due.getFullYear()}-${String(due.getMonth() + 1).padStart(2, "0")}-${String(due.getDate()).padStart(2, "0")}`
      : null;
    await onAdd({ title, due_date: dueStr });
    setTitle("");
    setDue(undefined);
  };

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Action items</p>
      {actions.length === 0 && <p className="text-xs text-muted-foreground">Nenhuma ação definida.</p>}
      <div className="space-y-1">
        {actions.map((a) => (
          <div key={a.id} className="flex items-center gap-2 group">
            <Checkbox checked={a.completed} onCheckedChange={(c) => onToggle(a.id, !!c)} disabled={disabled} />
            <span className={`flex-1 text-sm ${a.completed ? "line-through text-muted-foreground" : ""}`}>{a.title}</span>
            {a.due_date && (
              <span className="text-xs text-muted-foreground inline-flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {formatLocalDateBR(a.due_date)}
              </span>
            )}
            {!disabled && (
              <Button size="icon" variant="ghost" className="h-7 w-7 opacity-0 group-hover:opacity-100 focus-visible:opacity-100" onClick={() => onDelete(a.id)} aria-label={`Remover ação: ${a.title}`}>
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            )}
          </div>
        ))}
      </div>
      {!disabled && (
        <div className="flex gap-2">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nova ação..."
            onKeyDown={(e) => e.key === "Enter" && submit()}
            className="h-9 flex-1"
          />
          <DatePicker value={due} onChange={setDue} placeholder="Prazo" aria-label="Prazo da ação" className="h-9 w-40" />
          <Button size="sm" onClick={submit} disabled={!title.trim()}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

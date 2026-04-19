import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Trash2, Plus } from "lucide-react";
import type { OneOnOneTopic } from "@/hooks/oneonone.types";

interface Props {
  topics: OneOnOneTopic[];
  onAdd: (title: string) => void | Promise<void>;
  onToggle: (id: string, discussed: boolean) => void | Promise<void>;
  onDelete: (id: string) => void | Promise<void>;
  disabled?: boolean;
}

export function TopicsList({ topics, onAdd, onToggle, onDelete, disabled }: Props) {
  const [val, setVal] = useState("");
  const submit = async () => {
    if (!val.trim()) return;
    await onAdd(val);
    setVal("");
  };

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Tópicos</p>
      {topics.length === 0 && <p className="text-xs text-muted-foreground">Nenhum tópico ainda.</p>}
      <div className="space-y-1">
        {topics.map((t) => (
          <div key={t.id} className="flex items-center gap-2 group">
            <Checkbox checked={t.discussed} onCheckedChange={(c) => onToggle(t.id, !!c)} disabled={disabled} />
            <span className={`flex-1 text-sm ${t.discussed ? "line-through text-muted-foreground" : ""}`}>{t.title}</span>
            {!disabled && (
              <Button size="icon" variant="ghost" className="h-7 w-7 opacity-0 group-hover:opacity-100 focus-visible:opacity-100" onClick={() => onDelete(t.id)} aria-label={`Remover tópico: ${t.title}`}>
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            )}
          </div>
        ))}
      </div>
      {!disabled && (
        <div className="flex gap-2">
          <Input
            value={val}
            onChange={(e) => setVal(e.target.value)}
            placeholder="Adicionar tópico..."
            onKeyDown={(e) => e.key === "Enter" && submit()}
            className="h-9"
          />
          <Button size="sm" onClick={submit} disabled={!val.trim()}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

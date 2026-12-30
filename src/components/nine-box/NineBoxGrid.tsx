import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { BoxIndex, NineBoxConfig, NineBoxPerson } from "@/hooks/useNineBox";

interface NineBoxGridProps {
  config: NineBoxConfig | null;
  people: NineBoxPerson[];
  canEdit: boolean;
  onSelect: (person: NineBoxPerson) => void;
  onDrop: (person: NineBoxPerson, perfBox: BoxIndex, potBox: BoxIndex) => void;
}

const BOXES: BoxIndex[] = [1, 2, 3];

/** Quadrante efetivo (comitê tem precedência sobre a sugestão automática). */
export function effectiveBox(p: NineBoxPerson): { perf: BoxIndex | null; pot: BoxIndex | null } {
  return {
    perf: p.finalPerfBox ?? p.suggestedPerfBox,
    pot: p.finalPotBox ?? p.suggestedPotBox,
  };
}

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();

export function NineBoxGrid({ config, people, canEdit, onSelect, onDrop }: NineBoxGridProps) {
  const labelFor = (perf: BoxIndex, pot: BoxIndex) =>
    config?.quadrant_labels?.[`${perf}_${pot}`] ?? `${perf}/${pot}`;

  const cellPeople = (perf: BoxIndex, pot: BoxIndex) =>
    people.filter((p) => {
      const e = effectiveBox(p);
      return e.perf === perf && e.pot === pot;
    });

  return (
    <div className="flex gap-3">
      <div className="hidden sm:flex items-center">
        <span className="text-xs font-medium text-muted-foreground [writing-mode:vertical-rl] rotate-180">
          {config?.pot_axis_label ?? "Potencial"} →
        </span>
      </div>
      <div className="flex-1 space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {[3, 2, 1].flatMap((pot) =>
            BOXES.map((perf) => {
              const list = cellPeople(perf, pot as BoxIndex);
              return (
                <Card
                  key={`${perf}-${pot}`}
                  onDragOver={(e) => canEdit && e.preventDefault()}
                  onDrop={(e) => {
                    if (!canEdit) return;
                    e.preventDefault();
                    const id = e.dataTransfer.getData("text/plain");
                    const person = people.find((p) => p.userId === id);
                    if (person) onDrop(person, perf, pot as BoxIndex);
                  }}
                  className={cn(
                    "min-h-[140px] p-3 space-y-2 border-dashed transition-colors",
                    pot === 3 && perf === 3 && "bg-primary/5 border-primary/40",
                    pot === 1 && perf === 1 && "bg-destructive/5 border-destructive/40",
                  )}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-xs font-semibold">{labelFor(perf, pot as BoxIndex)}</p>
                    <span className="text-overline text-muted-foreground">{list.length}</span>
                  </div>
                  <div className="space-y-1.5">
                    {list.map((p) => (
                      <button
                        key={p.userId}
                        type="button"
                        draggable={canEdit}
                        onDragStart={(e) => e.dataTransfer.setData("text/plain", p.userId)}
                        onClick={() => onSelect(p)}
                        className="w-full flex items-center gap-2 rounded-md bg-muted/50 hover:bg-muted px-2 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Avatar className="h-6 w-6">
                          <AvatarImage src={p.avatarUrl ?? undefined} alt="" />
                          <AvatarFallback className="text-overline">
                            {initials(p.fullName)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="flex-1 truncate text-xs">{p.fullName}</span>
                        {p.finalPerfBox === null && (
                          <span className="text-overline text-muted-foreground">auto</span>
                        )}
                      </button>
                    ))}
                  </div>
                </Card>
              );
            }),
          )}
        </div>
        <p className="text-xs text-center text-muted-foreground">
          {config?.perf_axis_label ?? "Desempenho"} →
        </p>
      </div>
    </div>
  );
}

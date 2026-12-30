import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Search, Users, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
// import { toast } from "sonner";

interface Profile {
  id: string;
  full_name: string;
  job_title: string | null;
}

interface Props {
  trainingId: string;
  trainingTitle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEnroll: (userIds: string[]) => Promise<void>;
}

export function BulkEnrollDialog({ trainingId, trainingTitle, open, onOpenChange, onEnroll }: Props) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setLoading(true);
      (async () => {
        // Fetch all profiles and existing enrollments to exclude them
        const [{ data: profs }, { data: existing }] = await Promise.all([
          supabase.from("profiles").select("id, full_name, job_title").order("full_name"),
          supabase.from("training_enrollments").select("user_id").eq("training_id", trainingId),
        ]);
        
        const existingIds = new Set((existing ?? []).map(e => e.user_id));
        const filtered = (profs ?? []).filter(p => !existingIds.has(p.id));
        
        setProfiles(filtered as Profile[]);
        setLoading(false);
      })();
    } else {
      setSelectedIds(new Set());
      setSearch("");
    }
  }, [open, trainingId]);

  const filteredProfiles = profiles.filter(p => 
    p.full_name.toLowerCase().includes(search.toLowerCase()) ||
    (p.job_title?.toLowerCase() || "").includes(search.toLowerCase())
  );

  const toggleAll = () => {
    if (selectedIds.size === filteredProfiles.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredProfiles.map(p => p.id)));
    }
  };

  const toggleOne = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handleEnroll = async () => {
    if (selectedIds.size === 0) return;
    setSubmitting(true);
    await onEnroll(Array.from(selectedIds));
    setSubmitting(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Matrícula em Massa
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            Selecione os colaboradores para matricular em "{trainingTitle}"
          </p>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar colaborador..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex items-center justify-between px-2">
            <span className="text-xs font-medium text-muted-foreground">
              {selectedIds.size} selecionados
            </span>
            <Button variant="ghost" size="sm" onClick={toggleAll} className="h-7 text-xs">
              {selectedIds.size === filteredProfiles.length ? "Desmarcar todos" : "Selecionar todos"}
            </Button>
          </div>

          <ScrollArea className="h-[250px] border rounded-md p-2">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : filteredProfiles.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center p-4">
                <Users className="h-8 w-8 text-muted-foreground/40 mb-2" />
                <p className="text-sm text-muted-foreground">Nenhum colaborador disponível para matrícula.</p>
              </div>
            ) : (
              <div className="space-y-1">
                {filteredProfiles.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 p-2 rounded-sm hover:bg-muted/50 cursor-pointer"
                    onClick={() => toggleOne(p.id)}
                  >
                    <Checkbox checked={selectedIds.has(p.id)} onCheckedChange={() => toggleOne(p.id)} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium leading-none truncate">{p.full_name}</p>
                      {p.job_title && <p className="text-overline text-muted-foreground truncate">{p.job_title}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleEnroll} disabled={submitting || selectedIds.size === 0}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Matricular {selectedIds.size > 0 ? `(${selectedIds.size})` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

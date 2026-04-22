import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { DatePicker } from "@/components/ui/date-picker";
import { Plus } from "lucide-react";
import type { ProfileLite } from "@/hooks/oneonone.types";

interface Props {
  reports: ProfileLite[];
  onSubmit: (input: { report_id: string; scheduled_at: string; duration_minutes: number; notes?: string | null }) => Promise<void> | void;
  defaultReportId?: string;
  defaultDate?: Date;
  defaultTime?: string;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
}

const durationOptions = [15, 30, 45, 60].map((d) => ({ value: String(d), label: `${d} min` }));

export function OneOnOneForm({ reports, onSubmit, defaultReportId, defaultDate, defaultTime, trigger, open: controlledOpen, onOpenChange }: Props) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  const [reportId, setReportId] = useState(defaultReportId ?? "");
  const [date, setDate] = useState<Date | undefined>(defaultDate);
  const [time, setTime] = useState(defaultTime ?? "14:00");
  const [duration, setDuration] = useState(30);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Reaplica defaults quando o diálogo abre (criação rápida via grade)
  useEffect(() => {
    if (open) {
      if (defaultDate) setDate(defaultDate);
      if (defaultTime) setTime(defaultTime);
      if (defaultReportId) setReportId(defaultReportId);
    }
  }, [open, defaultDate, defaultTime, defaultReportId]);

  const handleSubmit = async () => {
    if (!reportId || !date || !time) return;
    setSubmitting(true);
    try {
      const [hh, mm] = time.split(":").map(Number);
      const local = new Date(date);
      local.setHours(hh, mm, 0, 0);
      const iso = local.toISOString();
      await onSubmit({ report_id: reportId, scheduled_at: iso, duration_minutes: duration, notes: notes || null });
      setOpen(false);
      setDate(undefined);
      setTime("14:00");
      setNotes("");
      setReportId(defaultReportId ?? "");
    } finally {
      setSubmitting(false);
    }
  };

  const reportOptions = reports.map((r) => ({
    value: r.id,
    label: `${r.full_name}${r.job_title ? ` · ${r.job_title}` : ""}`,
  }));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button className="gradient-primary shadow-glow">
            <Plus className="h-4 w-4 mr-2" />
            Agendar 1:1
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Agendar 1:1</DialogTitle>
          <DialogDescription>Combine uma conversa individual com seu liderado.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="oneonone-report">Liderado</Label>
            <NativeSelect
              id="oneonone-report"
              value={reportId}
              onValueChange={setReportId}
              options={reportOptions}
              placeholder={reports.length ? "Selecione" : "Sem liderados diretos"}
              disabled={!reports.length}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="oneonone-date">Data</Label>
              <DatePicker
                id="oneonone-date"
                value={date}
                onChange={setDate}
                placeholder="Selecione a data"
                aria-label="Data da 1:1"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="oneonone-time">Hora</Label>
              <Input id="oneonone-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="oneonone-duration">Duração (min)</Label>
            <NativeSelect
              id="oneonone-duration"
              value={String(duration)}
              onValueChange={(v) => setDuration(Number(v))}
              options={durationOptions}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="oneonone-notes">Pauta inicial (opcional)</Label>
            <Textarea id="oneonone-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Tópicos que quer abordar..." />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
          <Button onClick={handleSubmit} disabled={!reportId || !date || submitting}>Agendar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

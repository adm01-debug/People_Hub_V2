import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { DatePicker } from "@/components/ui/date-picker";
import { Plus } from "lucide-react";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import type { ProfileLite } from "@/hooks/oneonone.types";

const oneOnOneFormSchema = z.object({
  report_id: z.string().uuid({ message: "Selecione um liderado" }),
  date: z.date({ required_error: "Selecione uma data" }),
  time: z.string().regex(/^([01]\d|2[0-3]):?([0-5]\d)$/, { message: "Hora inválida" }),
  duration: z.coerce.number().min(5),
  notes: z.string().optional(),
});

type OneOnOneFormValues = z.infer<typeof oneOnOneFormSchema>;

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
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<OneOnOneFormValues>({
    resolver: zodResolver(oneOnOneFormSchema),
    defaultValues: {
      report_id: defaultReportId ?? "",
      date: defaultDate || new Date(),
      time: defaultTime ?? "14:00",
      duration: 30,
      notes: "",
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        report_id: defaultReportId ?? "",
        date: defaultDate || new Date(),
        time: defaultTime ?? "14:00",
        duration: 30,
        notes: "",
      });
    }
  }, [open, defaultDate, defaultTime, defaultReportId, form]);

  const handleSubmit = async (values: OneOnOneFormValues) => {
    setSubmitting(true);
    try {
      const [hh, mm] = values.time.split(":").map(Number);
      const local = new Date(values.date);
      local.setHours(hh, mm, 0, 0);
      const iso = local.toISOString();
      
      await onSubmit({
        report_id: values.report_id,
        scheduled_at: iso,
        duration_minutes: values.duration,
        notes: values.notes?.trim() || null
      });
      
      setOpen(false);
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
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="report_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Liderado</FormLabel>
                  <FormControl>
                    <NativeSelect
                      value={field.value}
                      onValueChange={field.onChange}
                      options={reportOptions}
                      placeholder={reports.length ? "Selecione" : "Sem liderados diretos"}
                      disabled={!reports.length}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Data</FormLabel>
                    <FormControl>
                      <DatePicker
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="Selecione a data"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="time"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Hora</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="duration"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Duração (min)</FormLabel>
                  <FormControl>
                    <NativeSelect
                      value={String(field.value)}
                      onValueChange={(v) => field.onChange(Number(v))}
                      options={durationOptions}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Pauta inicial (opcional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Tópicos que quer abordar..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={submitting}>Agendar</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

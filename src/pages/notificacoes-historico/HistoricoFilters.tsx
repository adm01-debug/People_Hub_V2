import { Filter, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import type { ProfileLite, ReadFilter } from "./types";

type TrainingLite = { id: string; title: string };

type Props = {
  query: string;
  setQuery: (v: string) => void;
  trainingFilter: string;
  setTrainingFilter: (v: string) => void;
  studentFilter: string;
  setStudentFilter: (v: string) => void;
  typeFilter: string;
  setTypeFilter: (v: string) => void;
  readFilter: ReadFilter;
  setReadFilter: (v: ReadFilter) => void;
  trainings: TrainingLite[];
  studentOptions: ProfileLite[];
  typeOptions: string[];
  activeFilters: number;
  onClear: () => void;
};

export function HistoricoFilters(props: Props) {
  const {
    query, setQuery,
    trainingFilter, setTrainingFilter,
    studentFilter, setStudentFilter,
    typeFilter, setTypeFilter,
    readFilter, setReadFilter,
    trainings, studentOptions, typeOptions,
    activeFilters, onClear,
  } = props;

  return (
    <Card className="shadow-card">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Filter className="h-4 w-4" />
          Filtros
          {activeFilters > 0 && (
            <Badge variant="secondary" className="ml-1">{activeFilters}</Badge>
          )}
        </CardTitle>
        <CardDescription>
          Refine por treinamento, destinatário, tipo ou status de leitura.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <label htmlFor="hist-search" className="sr-only">Buscar</label>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                id="hist-search"
                placeholder="Buscar por título, mensagem ou aluno..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>

          <NativeSelect
            aria-label="Filtrar por treinamento"
            value={trainingFilter}
            onValueChange={setTrainingFilter}
            options={[
              { value: "all", label: "Todos os treinamentos" },
              ...trainings.map((t) => ({ value: t.id, label: t.title })),
            ]}
          />

          <NativeSelect
            aria-label="Filtrar por aluno"
            value={studentFilter}
            onValueChange={setStudentFilter}
            options={[
              { value: "all", label: "Todos os alunos" },
              ...studentOptions.map((p) => ({ value: p.id, label: p.full_name })),
            ]}
          />

          <NativeSelect
            aria-label="Filtrar por tipo"
            value={typeFilter}
            onValueChange={setTypeFilter}
            options={[
              { value: "all", label: "Todos os tipos" },
              ...typeOptions.map((t) => ({ value: t, label: t })),
            ]}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {(["all", "unread", "read"] as const).map((opt) => (
            <Button
              key={opt}
              type="button"
              size="sm"
              variant={readFilter === opt ? "default" : "outline"}
              onClick={() => setReadFilter(opt)}
              aria-pressed={readFilter === opt}
            >
              {opt === "all" ? "Todas" : opt === "unread" ? "Não lidas" : "Lidas"}
            </Button>
          ))}
          {activeFilters > 0 && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onClear}
              className="ml-auto text-muted-foreground"
            >
              Limpar filtros
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

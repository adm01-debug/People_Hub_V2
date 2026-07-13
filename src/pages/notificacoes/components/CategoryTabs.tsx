import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CountBadge } from "./CountBadge";
import type { Category } from "../types";

interface Props {
  category: Category;
  setCategory: (v: Category) => void;
  categoryCounts: Record<Category, number>;
  loading: boolean;
}

export function CategoryTabs({ category, setCategory, categoryCounts, loading }: Props) {
  return (
    <Tabs value={category} onValueChange={(v) => setCategory(v as Category)}>
      <TabsList>
        <TabsTrigger value="all" aria-label={`Todas as categorias — ${categoryCounts.all} notificações`}>
          Todas <CountBadge count={categoryCounts.all} loading={loading} />
        </TabsTrigger>
        <TabsTrigger value="feedback" aria-label={`Feedback — ${categoryCounts.feedback} notificações`}>
          Feedback <CountBadge count={categoryCounts.feedback} loading={loading} />
        </TabsTrigger>
        <TabsTrigger value="oneonone" aria-label={`1:1 — ${categoryCounts.oneonone} notificações`}>
          1:1 <CountBadge count={categoryCounts.oneonone} loading={loading} />
        </TabsTrigger>
        <TabsTrigger
          value="evaluation"
          aria-label={`Avaliação — ${categoryCounts.evaluation} notificações`}
        >
          Avaliação <CountBadge count={categoryCounts.evaluation} loading={loading} />
        </TabsTrigger>
        <TabsTrigger value="other" aria-label={`Outras — ${categoryCounts.other} notificações`}>
          Outras <CountBadge count={categoryCounts.other} loading={loading} />
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
}

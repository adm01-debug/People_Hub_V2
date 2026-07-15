import { Calendar, ClipboardCheck, Target, GraduationCap } from "lucide-react";

/** Ícones associados a cada tipo de item da agenda ("Próximas ações"). */
export const UPCOMING_ICONS = {
  one_on_one: Calendar,
  evaluation: ClipboardCheck,
  kr_deadline: Target,
  pdi_action: GraduationCap,
} as const;

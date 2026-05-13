import { z } from "zod";

// Base schemas for reuse
export const idSchema = z.string().uuid();
export const dateSchema = z.string().datetime().or(z.date());

// Feedback Schema
export const feedbackSchema = z.object({
  to_id: idSchema,
  message: z.string().min(10, "A mensagem deve ter pelo menos 10 caracteres"),
  type: z.enum(["praise", "improvement", "observation"]),
  is_public: z.boolean().default(false),
});

// Survey Schema
export const surveySchema = z.object({
  title: z.string().min(3, "O título deve ter pelo menos 3 caracteres"),
  description: z.string().optional(),
  start_date: dateSchema,
  end_date: dateSchema,
  is_active: z.boolean().default(true),
});

// Objective Schema
export const objectiveSchema = z.object({
  title: z.string().min(5, "O objetivo deve ter pelo menos 5 caracteres"),
  description: z.string().optional(),
  cycle_id: idSchema,
  owner_id: idSchema,
  target_date: dateSchema.optional(),
});

// OneOnOne Schema
export const oneOnOneSchema = z.object({
  employee_id: idSchema,
  scheduled_at: dateSchema,
  notes: z.string().optional(),
  status: z.enum(["scheduled", "completed", "cancelled"]).default("scheduled"),
});

export type FeedbackInput = z.infer<typeof feedbackSchema>;
export type SurveyInput = z.infer<typeof surveySchema>;
export type ObjectiveInput = z.infer<typeof objectiveSchema>;
export type OneOnOneInput = z.infer<typeof oneOnOneSchema>;

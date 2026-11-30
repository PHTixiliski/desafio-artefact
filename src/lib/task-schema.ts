import { z } from "zod";

export const taskFields = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Enter a task title.")
    .max(120, "Use up to 120 characters for the title."),
  description: z
    .string()
    .trim()
    .max(2000, "Use up to 2,000 characters for the description.")
    .optional(),
});

export type TaskFields = z.infer<typeof taskFields>;
export type Task = TaskFields & { id: string; createdAt: string };

import { z } from "zod";

export const taskFields = z.object({
  titulo: z
    .string()
    .trim()
    .min(1, "Informe o título da tarefa.")
    .max(120, "Use até 120 caracteres no título."),
  descricao: z
    .string()
    .trim()
    .max(2000, "Use até 2.000 caracteres na descrição.")
    .optional(),
});

export type TaskFields = z.infer<typeof taskFields>;
export type Task = TaskFields & { id: string; dataCriacao: string };

import { initTRPC } from "@trpc/server";
import { z } from "zod";
import { taskFields } from "../lib/task-schema";
import { taskStore } from "./store";

const t = initTRPC.context<{ store: typeof taskStore }>().create({
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      message:
        error.cause instanceof z.ZodError
          ? error.cause.issues[0].message
          : shape.message,
    };
  },
});
const idInput = z.object({ id: z.uuid("Identificador de tarefa inválido.") });

export const appRouter = t.router({
  tarefas: t.router({
    listar: t.procedure
      .input(
        z
          .object({
            limit: z.number().int().min(1).max(50).default(12),
            cursor: z.number().int().positive().optional(),
          })
          .default({ limit: 12 }),
      )
      .query(({ ctx, input }) => ctx.store.list(input)),
    obter: t.procedure
      .input(idInput)
      .query(({ ctx, input }) => ctx.store.get(input.id)),
    criar: t.procedure
      .input(taskFields)
      .mutation(({ ctx, input }) => ctx.store.create(input)),
    atualizar: t.procedure
      .input(taskFields.extend(idInput.shape))
      .mutation(({ ctx, input: { id, ...fields } }) =>
        ctx.store.update(id, fields),
      ),
    deletar: t.procedure
      .input(idInput)
      .mutation(({ ctx, input }) => ctx.store.delete(input.id)),
  }),
});

export type AppRouter = typeof appRouter;
export const createCaller = () => appRouter.createCaller({ store: taskStore });
export type TaskPage = Awaited<
  ReturnType<ReturnType<typeof createCaller>["tarefas"]["listar"]>
>;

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
const idInput = z.object({ id: z.uuid("Invalid task ID.") });

export const appRouter = t.router({
  tasks: t.router({
    list: t.procedure
      .input(
        z
          .object({
            limit: z.number().int().min(1).max(50).default(12),
            cursor: z.number().int().positive().optional(),
          })
          .default({ limit: 12 }),
      )
      .query(({ ctx, input }) => ctx.store.list(input)),
    get: t.procedure
      .input(idInput)
      .query(({ ctx, input }) => ctx.store.get(input.id)),
    create: t.procedure
      .input(taskFields)
      .mutation(({ ctx, input }) => ctx.store.create(input)),
    update: t.procedure
      .input(taskFields.extend(idInput.shape))
      .mutation(({ ctx, input: { id, ...fields } }) =>
        ctx.store.update(id, fields),
      ),
    delete: t.procedure
      .input(idInput)
      .mutation(({ ctx, input }) => ctx.store.delete(input.id)),
  }),
});

export type AppRouter = typeof appRouter;
export const createCaller = () => appRouter.createCaller({ store: taskStore });
export type TaskPage = Awaited<
  ReturnType<ReturnType<typeof createCaller>["tasks"]["list"]>
>;

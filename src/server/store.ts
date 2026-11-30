import type { Task, TaskFields } from "../lib/task-schema";
import { TRPCError } from "@trpc/server";

export function createTaskStore() {
  const records = new Map<string, { task: Task; sequence: number }>();
  let sequence = 0;

  function get(id: string): Task {
    const record = records.get(id);
    if (!record)
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Tarefa não encontrada. Ela pode ter sido excluída.",
      });
    return record.task;
  }

  return {
    get,
    list({ limit, cursor }: { limit: number; cursor?: number }) {
      // A sequência mantém a paginação estável mesmo com inserções e exclusões entre páginas.
      const available = [...records.values()]
        .reverse()
        .filter((record) => cursor === undefined || record.sequence < cursor);
      const page = available.slice(0, limit);
      return {
        items: page.map((record) => record.task),
        nextCursor: available.length > limit ? page.at(-1)!.sequence : null,
        total: records.size,
      };
    },
    create(fields: TaskFields) {
      const task: Task = {
        ...fields,
        id: crypto.randomUUID(),
        dataCriacao: new Date().toISOString(),
      };
      records.set(task.id, { task, sequence: ++sequence });
      return task;
    },
    update(id: string, fields: TaskFields) {
      const task = { ...get(id), ...fields };
      records.get(id)!.task = task;
      return task;
    },
    delete(id: string) {
      get(id);
      records.delete(id);
      return { id };
    },
  };
}

// Compartilha a memória entre SSR e API e preserva os dados durante hot reload local.
// Reinícios e processos diferentes continuam tendo estados independentes, por definição.
const globalStore = globalThis as typeof globalThis & {
  taskStore?: ReturnType<typeof createTaskStore>;
};
export const taskStore = (globalStore.taskStore ??= createTaskStore());

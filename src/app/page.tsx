import { createCaller } from "@/server/router";
import { TaskList } from "@/components/task-list";

// Renderiza dados a cada requisição; o cliente continua a paginação via HTTP/tRPC.
export const dynamic = "force-dynamic";

export default async function Home() {
  const page = await createCaller().tarefas.listar({ limit: 12 });
  return <TaskList initialPage={page} />;
}

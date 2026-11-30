import { TRPCError } from "@trpc/server";
import { notFound } from "next/navigation";
import { TaskForm } from "@/components/task-form";
import { createCaller } from "@/server/router";

export const dynamic = "force-dynamic";
export const metadata = { title: "Editar tarefa" };

export default async function EditTask({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  try {
    const task = await createCaller().tarefas.obter({ id });
    return <TaskForm task={task} />;
  } catch (error) {
    if (
      error instanceof TRPCError &&
      (error.code === "NOT_FOUND" || error.code === "BAD_REQUEST")
    )
      notFound();
    throw error;
  }
}

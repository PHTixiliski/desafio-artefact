import { createCaller } from "@/server/router";
import { TaskList } from "@/components/task-list";

// Renders data on each request; the client continues pagination over HTTP/tRPC.
export const dynamic = "force-dynamic";

export default async function Home() {
  const page = await createCaller().tasks.list({ limit: 12 });
  return <TaskList initialPage={page} />;
}

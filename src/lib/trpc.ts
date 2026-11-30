"use client";

import { createTRPCClient, httpBatchLink, TRPCClientError } from "@trpc/client";
import type { AppRouter } from "@/server/router";

export const trpc = createTRPCClient<AppRouter>({
  links: [httpBatchLink({ url: "/api/trpc" })],
});

export function errorMessage(error: unknown) {
  if (error instanceof TRPCClientError && !error.data) {
    return "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.";
  }
  return error instanceof Error
    ? error.message
    : "Não foi possível concluir a operação. Tente novamente.";
}

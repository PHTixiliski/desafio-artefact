import { test, expect } from "@playwright/test";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import type { AppRouter } from "../../src/server/router";

const api = createTRPCClient<AppRouter>({
  links: [httpBatchLink({ url: "http://127.0.0.1:3100/api/trpc" })],
});

test.beforeEach(async () => {
  let page = await api.tarefas.listar.query({ limit: 50 });
  while (page.items.length) {
    for (const task of page.items)
      await api.tarefas.deletar.mutate({ id: task.id });
    page = await api.tarefas.listar.query({ limit: 50 });
  }
});

test("cria, valida, renderiza no servidor, edita e exclui uma tarefa", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(
    page.getByText("Um novo começo, uma tarefa de cada vez."),
  ).toBeVisible();
  await page.getByRole("link", { name: "Nova tarefa", exact: true }).click();
  await page.getByRole("button", { name: "Criar tarefa", exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Informe o título da tarefa.",
  );
  await page.getByLabel("Título").fill("Preparar reunião fictícia");
  await page.getByLabel("Descrição").fill("Revisar a pauta de demonstração.");
  await page.getByRole("button", { name: "Criar tarefa", exact: true }).click();
  await expect(page.getByRole("status")).toContainText(
    "Tarefa criada com sucesso.",
  );
  await expect(
    page.getByRole("heading", { name: "Preparar reunião fictícia" }),
  ).toBeVisible();
  const html = await (await request.get("/")).text();
  expect(html).toContain("Preparar reunião fictícia");
  expect(html).toContain("Revisar a pauta de demonstração.");
  await page
    .getByRole("link", { name: "Editar Preparar reunião fictícia" })
    .click();
  await expect(page.getByLabel("Descrição")).toHaveValue(
    "Revisar a pauta de demonstração.",
  );
  await page.getByLabel("Título").fill("Revisar pauta fictícia");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Tarefa atualizada com sucesso.",
  );
  await page
    .getByRole("button", { name: "Excluir Revisar pauta fictícia" })
    .click();
  await page.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Revisar pauta fictícia" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Excluir Revisar pauta fictícia" })
    .click();
  await page.getByRole("button", { name: "Confirmar", exact: true }).click();
  await expect(page.getByRole("status")).toContainText(
    "Tarefa excluída com sucesso.",
  );
  await expect(
    page.getByText("Um novo começo, uma tarefa de cada vez."),
  ).toBeVisible();
});

test("carrega páginas adicionais e mantém as tarefas no HTML inicial", async ({
  page,
  request,
}) => {
  for (let index = 1; index <= 26; index++)
    await api.tarefas.criar.mutate({ titulo: `Tarefa fictícia ${index}` });
  const response = await request.get("/");
  const html = await response.text();
  expect(html).toContain("Tarefa fictícia 26");
  // A primeira página contém 12 tarefas; as demais chegam pelo cliente.
  expect(html).not.toContain("Tarefa fictícia 1</h3>");
  await page.goto("/");
  await expect(page.locator("article")).toHaveCount(12);
  await page
    .getByRole("button", { name: "Carregar mais tarefas" })
    .scrollIntoViewIfNeeded();
  await expect(page.locator("article")).toHaveCount(24);
  await page
    .getByRole("button", { name: "Carregar mais tarefas" })
    .scrollIntoViewIfNeeded();
  await expect(page.locator("article")).toHaveCount(26);
  await expect(
    page.getByText("Tudo por aqui. Um passo de cada vez."),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("mostra falha de rede e permite tentar salvar novamente", async ({
  page,
}) => {
  await page.goto("/tarefas/nova");
  await page.getByLabel("Título").fill("Exemplo fictício de falha");
  await page.route("**/api/trpc/**", (route) => route.abort());
  await page.getByRole("button", { name: "Criar tarefa", exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Criar tarefa", exact: true }),
  ).toBeEnabled();
  await page.unroute("**/api/trpc/**");
  await page.getByRole("button", { name: "Criar tarefa", exact: true }).click();
  await expect(page.getByRole("status")).toContainText(
    "Tarefa criada com sucesso.",
  );
});

test("mostra página de tarefa inexistente", async ({ page }) => {
  // Em respostas com streaming, o Next.js pode enviar HTTP 200 antes do notFound.
  await page.goto("/tarefas/00000000-0000-4000-8000-000000000000/editar");
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
    "content",
    "noindex",
  );
  await expect(
    page.getByRole("heading", { name: "Não encontramos por aqui." }),
  ).toBeVisible();
});

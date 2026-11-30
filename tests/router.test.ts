import assert from "node:assert/strict";
import { test } from "node:test";
import { appRouter } from "../src/server/router";
import { createTaskStore } from "../src/server/store";

const caller = () => appRouter.createCaller({ store: createTaskStore() });
const missing = "00000000-0000-4000-8000-000000000000";

test("CRUD: cria, lista, consulta, atualiza e exclui uma tarefa", async () => {
  const api = caller().tarefas;
  assert.deepEqual((await api.listar()).items, []);
  const task = await api.criar({ titulo: "  Preparar apresentação  " });
  assert.equal(task.titulo, "Preparar apresentação");
  assert.ok(Number.isFinite(Date.parse(task.dataCriacao)));
  assert.equal((await api.obter({ id: task.id })).id, task.id);
  assert.equal((await api.listar()).total, 1);
  const edited = await api.atualizar({
    id: task.id,
    titulo: "Revisar apresentação",
    descricao: "  Dados fictícios  ",
  });
  assert.equal(edited.descricao, "Dados fictícios");
  assert.equal(edited.dataCriacao, task.dataCriacao);
  assert.equal(edited.id, task.id);
  await api.deletar({ id: task.id });
  assert.equal((await api.listar()).total, 0);
});

test("valida título obrigatório e limites dos campos no backend", async () => {
  const api = caller().tarefas;
  for (const titulo of ["", "   ", "x".repeat(121)]) {
    await assert.rejects(api.criar({ titulo }), { code: "BAD_REQUEST" });
  }
  await assert.rejects(
    api.criar({ titulo: "Título", descricao: "x".repeat(2001) }),
    { code: "BAD_REQUEST" },
  );
  const task = await api.criar({ titulo: "Válida" });
  await assert.rejects(api.atualizar({ id: task.id, titulo: " " }), {
    code: "BAD_REQUEST",
  });
  assert.equal((await api.obter({ id: task.id })).titulo, "Válida");
});

test("retorna erros significativos para tarefas inexistentes e IDs inválidos", async () => {
  const api = caller().tarefas;
  await assert.rejects(api.obter({ id: missing }), {
    code: "NOT_FOUND",
    message: /Tarefa não encontrada/,
  });
  await assert.rejects(api.atualizar({ id: missing, titulo: "Título" }), {
    code: "NOT_FOUND",
  });
  await assert.rejects(api.deletar({ id: missing }), { code: "NOT_FOUND" });
  await assert.rejects(api.obter({ id: "inválido" }), { code: "BAD_REQUEST" });
});

test("pagina sem repetir ou pular tarefas quando a lista muda", async () => {
  const api = caller().tarefas;
  const tasks = [];
  for (let index = 0; index < 5; index++)
    tasks.push(await api.criar({ titulo: `Tarefa ${index}` }));
  const first = await api.listar({ limit: 2 });
  assert.deepEqual(
    first.items.map((task) => task.id),
    [tasks[4].id, tasks[3].id],
  );
  assert.ok(first.nextCursor);
  // Excluir a tarefa usada como referência não invalida o cursor numérico.
  await api.deletar({ id: tasks[3].id });
  await api.criar({ titulo: "Tarefa nova" });
  const second = await api.listar({ limit: 2, cursor: first.nextCursor });
  assert.deepEqual(
    second.items.map((task) => task.id),
    [tasks[2].id, tasks[1].id],
  );
  const last = await api.listar({ limit: 2, cursor: second.nextCursor! });
  assert.deepEqual(
    last.items.map((task) => task.id),
    [tasks[0].id],
  );
  assert.equal(last.nextCursor, null);
  assert.equal(last.total, 5);
});

test("valida parâmetros da paginação e gera identificadores únicos", async () => {
  const api = caller().tarefas;
  await assert.rejects(api.listar({ limit: 0 }), { code: "BAD_REQUEST" });
  await assert.rejects(api.listar({ limit: 51 }), { code: "BAD_REQUEST" });
  await assert.rejects(api.listar({ cursor: -1 }), { code: "BAD_REQUEST" });
  const tasks = await Promise.all(
    Array.from({ length: 30 }, () => api.criar({ titulo: "Fictícia" })),
  );
  assert.equal(new Set(tasks.map((task) => task.id)).size, 30);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { appRouter } from "../src/server/router";
import { createTaskStore } from "../src/server/store";

const caller = () => appRouter.createCaller({ store: createTaskStore() });
const missing = "00000000-0000-4000-8000-000000000000";

test("CRUD: creates, lists, retrieves, updates, and deletes a task", async () => {
  const api = caller().tasks;
  assert.deepEqual((await api.list()).items, []);
  const task = await api.create({ title: "  Prepare presentation  " });
  assert.equal(task.title, "Prepare presentation");
  assert.ok(Number.isFinite(Date.parse(task.createdAt)));
  assert.equal((await api.get({ id: task.id })).id, task.id);
  assert.equal((await api.list()).total, 1);
  const edited = await api.update({
    id: task.id,
    title: "Review presentation",
    description: "  Fictional data  ",
  });
  assert.equal(edited.description, "Fictional data");
  assert.equal(edited.createdAt, task.createdAt);
  assert.equal(edited.id, task.id);
  await api.delete({ id: task.id });
  assert.equal((await api.list()).total, 0);
});

test("validates required titles and field length limits on the server", async () => {
  const api = caller().tasks;
  for (const title of ["", "   ", "x".repeat(121)]) {
    await assert.rejects(api.create({ title }), { code: "BAD_REQUEST" });
  }
  await assert.rejects(
    api.create({ title: "Title", description: "x".repeat(2001) }),
    { code: "BAD_REQUEST" },
  );
  const task = await api.create({ title: "Valid" });
  await assert.rejects(api.update({ id: task.id, title: " " }), {
    code: "BAD_REQUEST",
  });
  assert.equal((await api.get({ id: task.id })).title, "Valid");
});

test("returns meaningful errors for missing tasks and invalid IDs", async () => {
  const api = caller().tasks;
  await assert.rejects(api.get({ id: missing }), {
    code: "NOT_FOUND",
    message: /Task not found/,
  });
  await assert.rejects(api.update({ id: missing, title: "Title" }), {
    code: "NOT_FOUND",
  });
  await assert.rejects(api.delete({ id: missing }), { code: "NOT_FOUND" });
  await assert.rejects(api.get({ id: "invalid" }), { code: "BAD_REQUEST" });
});

test("paginates without duplicates or skipped tasks when the list changes", async () => {
  const api = caller().tasks;
  const tasks = [];
  for (let index = 0; index < 5; index++)
    tasks.push(await api.create({ title: `Task ${index}` }));
  const first = await api.list({ limit: 2 });
  assert.deepEqual(
    first.items.map((task) => task.id),
    [tasks[4].id, tasks[3].id],
  );
  assert.ok(first.nextCursor);
  // Deleting the reference task does not invalidate the numeric cursor.
  await api.delete({ id: tasks[3].id });
  await api.create({ title: "New task" });
  const second = await api.list({ limit: 2, cursor: first.nextCursor });
  assert.deepEqual(
    second.items.map((task) => task.id),
    [tasks[2].id, tasks[1].id],
  );
  const last = await api.list({ limit: 2, cursor: second.nextCursor! });
  assert.deepEqual(
    last.items.map((task) => task.id),
    [tasks[0].id],
  );
  assert.equal(last.nextCursor, null);
  assert.equal(last.total, 5);
});

test("validates pagination parameters and generates unique IDs", async () => {
  const api = caller().tasks;
  await assert.rejects(api.list({ limit: 0 }), { code: "BAD_REQUEST" });
  await assert.rejects(api.list({ limit: 51 }), { code: "BAD_REQUEST" });
  await assert.rejects(api.list({ cursor: -1 }), { code: "BAD_REQUEST" });
  const tasks = await Promise.all(
    Array.from({ length: 30 }, () => api.create({ title: "Fictional" })),
  );
  assert.equal(new Set(tasks.map((task) => task.id)).size, 30);
});

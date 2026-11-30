import { test, expect } from "@playwright/test";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import type { AppRouter } from "../../src/server/router";

const api = createTRPCClient<AppRouter>({
  links: [httpBatchLink({ url: "http://127.0.0.1:3100/api/trpc" })],
});

test.beforeEach(async () => {
  let page = await api.tasks.list.query({ limit: 50 });
  while (page.items.length) {
    for (const task of page.items)
      await api.tasks.delete.mutate({ id: task.id });
    page = await api.tasks.list.query({ limit: 50 });
  }
});

test("creates, validates, server-renders, edits, and deletes a task", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(
    page.getByText("A fresh start, one task at a time."),
  ).toBeVisible();
  await page.getByRole("link", { name: "New task", exact: true }).click();
  await page.getByRole("button", { name: "Create task", exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Enter a task title.",
  );
  await page.getByLabel("Title").fill("Prepare fictional meeting");
  await page.getByLabel("Description").fill("Review the demonstration agenda.");
  await page.getByRole("button", { name: "Create task", exact: true }).click();
  await expect(page.getByRole("status")).toContainText(
    "Task created successfully.",
  );
  await expect(
    page.getByRole("heading", { name: "Prepare fictional meeting" }),
  ).toBeVisible();
  const html = await (await request.get("/")).text();
  expect(html).toContain("Prepare fictional meeting");
  expect(html).toContain("Review the demonstration agenda.");
  await page
    .getByRole("link", { name: "Edit Prepare fictional meeting" })
    .click();
  await expect(page.getByLabel("Description")).toHaveValue(
    "Review the demonstration agenda.",
  );
  await page.getByLabel("Title").fill("Review fictional agenda");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Task updated successfully.",
  );
  await page
    .getByRole("button", { name: "Delete Review fictional agenda" })
    .click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Review fictional agenda" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Delete Review fictional agenda" })
    .click();
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(page.getByRole("status")).toContainText(
    "Task deleted successfully.",
  );
  await expect(
    page.getByText("A fresh start, one task at a time."),
  ).toBeVisible();
});

test("loads additional pages and includes tasks in the initial HTML", async ({
  page,
  request,
}) => {
  for (let index = 1; index <= 26; index++)
    await api.tasks.create.mutate({ title: `Fictional task ${index}` });
  const response = await request.get("/");
  const html = await response.text();
  expect(html).toContain("Fictional task 26");
  // The first page contains 12 tasks; the client fetches the remaining pages.
  expect(html).not.toContain("Fictional task 1</h3>");
  await page.goto("/");
  await expect(page.locator("article")).toHaveCount(12);
  await page
    .getByRole("button", { name: "Load more tasks" })
    .scrollIntoViewIfNeeded();
  await expect(page.locator("article")).toHaveCount(24);
  await page
    .getByRole("button", { name: "Load more tasks" })
    .scrollIntoViewIfNeeded();
  await expect(page.locator("article")).toHaveCount(26);
  await expect(
    page.getByText("You’re all caught up. One step at a time."),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("shows network failures and allows retrying a save", async ({ page }) => {
  await page.goto("/tasks/new");
  await page.getByLabel("Title").fill("Fictional failure example");
  await page.route("**/api/trpc/**", (route) => route.abort());
  await page.getByRole("button", { name: "Create task", exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Create task", exact: true }),
  ).toBeEnabled();
  await page.unroute("**/api/trpc/**");
  await page.getByRole("button", { name: "Create task", exact: true }).click();
  await expect(page.getByRole("status")).toContainText(
    "Task created successfully.",
  );
});

test("shows the missing-task page", async ({ page }) => {
  // For streamed responses, Next.js may send HTTP 200 before notFound runs.
  await page.goto("/tasks/00000000-0000-4000-8000-000000000000/edit");
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
    "content",
    "noindex",
  );
  await expect(
    page.getByRole("heading", { name: "We couldn’t find that." }),
  ).toBeVisible();
});

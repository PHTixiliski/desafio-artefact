"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { taskFields, type Task } from "@/lib/task-schema";
import { errorMessage, trpc } from "@/lib/trpc";

export function TaskForm({ task }: { task?: Task }) {
  const router = useRouter();
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const parsed = taskFields.safeParse({ title, description });
    if (!parsed.success) {
      setErrors(
        Object.fromEntries(
          parsed.error.issues.map((issue) => [
            String(issue.path[0]),
            issue.message,
          ]),
        ),
      );
      return;
    }
    setErrors({});
    setError(null);
    setSaving(true);
    try {
      if (task) await trpc.tasks.update.mutate({ id: task.id, ...parsed.data });
      else await trpc.tasks.create.mutate(parsed.data);
      router.push(`/?success=${task ? "updated" : "created"}`);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <div className="form-page">
      <Link className="back-link" href="/">
        Back to tasks
      </Link>
      <p className="eyebrow">
        {task ? "EVERY DETAIL MATTERS" : "ONE STEP TOWARD GETTING ORGANIZED"}
      </p>
      <h1>
        {task ? "Edit task" : "New task"}
        <span className="title-dot">.</span>
      </h1>
      <p className="subtitle">
        {task
          ? "Update the details and pick up where you left off."
          : "Get the idea out of your head and onto the page."}
      </p>
      <form
        className="form-card"
        onSubmit={submit}
        noValidate
        aria-busy={saving}
      >
        {error && (
          <div className="notice error" role="alert">
            {error}
          </div>
        )}
        <div className="field">
          <label htmlFor="title">
            Title <span className="required">*</span>
          </label>
          <input
            autoFocus
            id="title"
            name="title"
            required
            maxLength={120}
            value={title}
            disabled={saving}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="What needs to be done?"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? "title-error" : "title-hint"}
          />
          {errors.title ? (
            <p className="field-error" id="title-error" role="alert">
              {errors.title}
            </p>
          ) : (
            <p className="field-hint" id="title-hint">
              A clear title helps you take the first step.
            </p>
          )}
        </div>
        <div className="field">
          <label htmlFor="description">
            Description <span className="optional">optional</span>
          </label>
          <textarea
            id="description"
            name="description"
            rows={6}
            maxLength={2000}
            value={description}
            disabled={saving}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Add details, ideas, or important information…"
            aria-invalid={Boolean(errors.description)}
            aria-describedby="description-hint"
          />
          <p className="field-hint" id="description-hint">
            {errors.description ||
              `${description.length.toLocaleString("en-US")} / 2,000 characters`}
          </p>
        </div>
        <div className="form-actions">
          <Link
            className={`button secondary ${saving ? "disabled" : ""}`}
            href="/"
            aria-disabled={saving}
            tabIndex={saving ? -1 : undefined}
          >
            Cancel
          </Link>
          <button className="button primary" type="submit" disabled={saving}>
            {saving ? "Saving…" : task ? "Save changes" : "Create task"}
          </button>
        </div>
      </form>
      <p className="form-note">
        Simple as that. You can edit or delete the task whenever you like.
      </p>
    </div>
  );
}

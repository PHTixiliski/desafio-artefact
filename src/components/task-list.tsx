"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { errorMessage, trpc } from "@/lib/trpc";
import type { TaskPage } from "@/server/router";

export function TaskList({ initialPage }: { initialPage: TaskPage }) {
  const params = useSearchParams();
  const [page, setPage] = useState(initialPage);
  const [notice, setNotice] = useState<{ error: boolean; text: string } | null>(
    () => {
      const result = params.get("success");
      return result === "created" || result === "updated"
        ? { error: false, text: `Task ${result} successfully.` }
        : null;
    },
  );
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const busy = useRef(false);
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPage(initialPage);
  }, [initialPage]);
  useEffect(() => {
    if (params.has("success")) window.history.replaceState(null, "", "/");
  }, [params]);

  const loadMore = useCallback(async () => {
    if (page.nextCursor === null || busy.current) return;
    busy.current = true;
    setLoading(true);
    setLoadError(false);
    try {
      const next = await trpc.tasks.list.query({
        limit: 12,
        cursor: page.nextCursor,
      });
      setPage((current) => ({
        ...next,
        items: [
          ...current.items,
          ...next.items.filter(
            (item) =>
              !current.items.some((existing) => existing.id === item.id),
          ),
        ],
      }));
    } catch (error) {
      setNotice({ error: true, text: errorMessage(error) });
      setLoadError(true);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [page.nextCursor]);

  useEffect(() => {
    if (!sentinel.current || loadError || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void loadMore();
      },
      { rootMargin: "160px" },
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [loadMore, loadError]);

  async function remove(id: string) {
    if (busy.current) return;
    busy.current = true;
    setDeleting(id);
    setNotice(null);
    try {
      await trpc.tasks.delete.mutate({ id });
      setPage((current) => ({
        ...current,
        items: current.items.filter((task) => task.id !== id),
        total: Math.max(0, current.total - 1),
      }));
      setNotice({ error: false, text: "Task deleted successfully." });
    } catch (error) {
      setNotice({ error: true, text: errorMessage(error) });
    } finally {
      busy.current = false;
      setDeleting(null);
      setConfirming(null);
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR SPACE TO GET ORGANIZED</p>
          <h1>
            My tasks<span className="title-dot">.</span>
          </h1>
          <p className="subtitle">
            Organize your ideas. Make room for what matters.
          </p>
        </div>
        <Link className="button primary" href="/tasks/new">
          <span aria-hidden="true">＋</span> New task
        </Link>
      </div>
      {notice && (
        <div
          className={`notice ${notice.error ? "error" : "success"}`}
          role={notice.error ? "alert" : "status"}
        >
          <span>{notice.text}</span>
          <button aria-label="Dismiss message" onClick={() => setNotice(null)}>
            ×
          </button>
        </div>
      )}
      <section className="tasks-section" aria-labelledby="list-title">
        <div className="section-heading">
          <h2 id="list-title">
            All tasks <span className="count">{page.total}</span>
          </h2>
          <span className="muted">Newest first</span>
        </div>
        {page.items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon" aria-hidden="true">
              ✓
            </div>
            <h2>A fresh start, one task at a time.</h2>
            <p>Add your first task and organize what comes next.</p>
            <Link className="button primary" href="/tasks/new">
              Create your first task
            </Link>
          </div>
        ) : (
          <div className="task-grid">
            {page.items.map((task) => (
              <article className="task-card" key={task.id}>
                <div className="card-top">
                  <span className="task-symbol" aria-hidden="true">
                    ≡
                  </span>
                  <time dateTime={task.createdAt}>
                    {new Intl.DateTimeFormat("en-US", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      timeZone: "America/Sao_Paulo",
                    }).format(new Date(task.createdAt))}
                  </time>
                </div>
                <h3>{task.title}</h3>
                <p
                  className={`task-description ${!task.description ? "muted" : ""}`}
                >
                  {task.description || "No description added."}
                </p>
                <div className="card-actions">
                  {confirming === task.id ? (
                    <>
                      <span className="confirm-label">Delete task?</span>
                      <button
                        className="text-button"
                        disabled={deleting !== null}
                        onClick={() => setConfirming(null)}
                      >
                        Cancel
                      </button>
                      <button
                        className="text-button danger"
                        disabled={deleting !== null}
                        onClick={() => void remove(task.id)}
                      >
                        {deleting === task.id ? "Deleting…" : "Confirm"}
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        className="text-button"
                        href={`/tasks/${task.id}/edit`}
                        aria-label={`Edit ${task.title}`}
                      >
                        Edit
                      </Link>
                      <button
                        className="text-button danger"
                        disabled={deleting !== null || loading}
                        aria-label={`Delete ${task.title}`}
                        onClick={() => setConfirming(task.id)}
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
        {page.nextCursor !== null && (
          <div className="load-more" ref={sentinel}>
            <button
              className="button secondary"
              disabled={loading || deleting !== null}
              onClick={() => void loadMore()}
            >
              {loading
                ? "Loading tasks…"
                : loadError
                  ? "Try loading again"
                  : "Load more tasks"}
            </button>
          </div>
        )}
        {page.items.length > 0 && page.nextCursor === null && (
          <p className="list-end">You’re all caught up. One step at a time.</p>
        )}
      </section>
    </>
  );
}

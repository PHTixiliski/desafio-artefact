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
      const result = params.get("sucesso");
      return result === "criada" || result === "atualizada"
        ? { error: false, text: `Tarefa ${result} com sucesso.` }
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
    if (params.has("sucesso")) window.history.replaceState(null, "", "/");
  }, [params]);

  const loadMore = useCallback(async () => {
    if (page.nextCursor === null || busy.current) return;
    busy.current = true;
    setLoading(true);
    setLoadError(false);
    try {
      const next = await trpc.tarefas.listar.query({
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
      await trpc.tarefas.deletar.mutate({ id });
      setPage((current) => ({
        ...current,
        items: current.items.filter((task) => task.id !== id),
        total: Math.max(0, current.total - 1),
      }));
      setNotice({ error: false, text: "Tarefa excluída com sucesso." });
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
          <p className="eyebrow">SEU ESPAÇO DE ORGANIZAÇÃO</p>
          <h1>
            Minhas tarefas<span className="title-dot">.</span>
          </h1>
          <p className="subtitle">
            Organize suas ideias. Abra espaço para o que importa.
          </p>
        </div>
        <Link className="button primary" href="/tarefas/nova">
          <span aria-hidden="true">＋</span> Nova tarefa
        </Link>
      </div>
      {notice && (
        <div
          className={`notice ${notice.error ? "error" : "success"}`}
          role={notice.error ? "alert" : "status"}
        >
          <span>{notice.text}</span>
          <button aria-label="Fechar mensagem" onClick={() => setNotice(null)}>
            ×
          </button>
        </div>
      )}
      <section className="tasks-section" aria-labelledby="list-title">
        <div className="section-heading">
          <h2 id="list-title">
            Todas as tarefas <span className="count">{page.total}</span>
          </h2>
          <span className="muted">Mais recentes primeiro</span>
        </div>
        {page.items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon" aria-hidden="true">
              ✓
            </div>
            <h2>Um novo começo, uma tarefa de cada vez.</h2>
            <p>
              Adicione sua primeira tarefa e organize o que vem pela frente.
            </p>
            <Link className="button primary" href="/tarefas/nova">
              Criar primeira tarefa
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
                  <time dateTime={task.dataCriacao}>
                    {new Intl.DateTimeFormat("pt-BR", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      timeZone: "America/Sao_Paulo",
                    }).format(new Date(task.dataCriacao))}
                  </time>
                </div>
                <h3>{task.titulo}</h3>
                <p
                  className={`task-description ${!task.descricao ? "muted" : ""}`}
                >
                  {task.descricao || "Nenhuma descrição adicionada."}
                </p>
                <div className="card-actions">
                  {confirming === task.id ? (
                    <>
                      <span className="confirm-label">Excluir tarefa?</span>
                      <button
                        className="text-button"
                        disabled={deleting !== null}
                        onClick={() => setConfirming(null)}
                      >
                        Cancelar
                      </button>
                      <button
                        className="text-button danger"
                        disabled={deleting !== null}
                        onClick={() => void remove(task.id)}
                      >
                        {deleting === task.id ? "Excluindo…" : "Confirmar"}
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        className="text-button"
                        href={`/tarefas/${task.id}/editar`}
                        aria-label={`Editar ${task.titulo}`}
                      >
                        Editar
                      </Link>
                      <button
                        className="text-button danger"
                        disabled={deleting !== null || loading}
                        aria-label={`Excluir ${task.titulo}`}
                        onClick={() => setConfirming(task.id)}
                      >
                        Excluir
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
                ? "Carregando tarefas…"
                : loadError
                  ? "Tentar carregar novamente"
                  : "Carregar mais tarefas"}
            </button>
          </div>
        )}
        {page.items.length > 0 && page.nextCursor === null && (
          <p className="list-end">Tudo por aqui. Um passo de cada vez.</p>
        )}
      </section>
    </>
  );
}

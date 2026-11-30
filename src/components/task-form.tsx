"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { taskFields, type Task } from "@/lib/task-schema";
import { errorMessage, trpc } from "@/lib/trpc";

export function TaskForm({ task }: { task?: Task }) {
  const router = useRouter();
  const [titulo, setTitulo] = useState(task?.titulo ?? "");
  const [descricao, setDescricao] = useState(task?.descricao ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const parsed = taskFields.safeParse({ titulo, descricao });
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
      if (task)
        await trpc.tarefas.atualizar.mutate({ id: task.id, ...parsed.data });
      else await trpc.tarefas.criar.mutate(parsed.data);
      router.push(`/?sucesso=${task ? "atualizada" : "criada"}`);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <div className="form-page">
      <Link className="back-link" href="/">
        Voltar para tarefas
      </Link>
      <p className="eyebrow">
        {task ? "CADA DETALHE CONTA" : "UM PASSO PARA SE ORGANIZAR"}
      </p>
      <h1>
        {task ? "Editar tarefa" : "Nova tarefa"}
        <span className="title-dot">.</span>
      </h1>
      <p className="subtitle">
        {task
          ? "Ajuste os detalhes e continue de onde parou."
          : "Tire a ideia da cabeça e coloque no papel."}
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
          <label htmlFor="titulo">
            Título <span className="required">*</span>
          </label>
          <input
            autoFocus
            id="titulo"
            name="titulo"
            required
            maxLength={120}
            value={titulo}
            disabled={saving}
            onChange={(event) => setTitulo(event.target.value)}
            placeholder="O que precisa ser feito?"
            aria-invalid={Boolean(errors.titulo)}
            aria-describedby={errors.titulo ? "titulo-error" : "titulo-hint"}
          />
          {errors.titulo ? (
            <p className="field-error" id="titulo-error" role="alert">
              {errors.titulo}
            </p>
          ) : (
            <p className="field-hint" id="titulo-hint">
              Um título claro ajuda a dar o primeiro passo.
            </p>
          )}
        </div>
        <div className="field">
          <label htmlFor="descricao">
            Descrição <span className="optional">opcional</span>
          </label>
          <textarea
            id="descricao"
            name="descricao"
            rows={6}
            maxLength={2000}
            value={descricao}
            disabled={saving}
            onChange={(event) => setDescricao(event.target.value)}
            placeholder="Adicione detalhes, ideias ou informações importantes…"
            aria-invalid={Boolean(errors.descricao)}
            aria-describedby="descricao-hint"
          />
          <p className="field-hint" id="descricao-hint">
            {errors.descricao ||
              `${descricao.length.toLocaleString("pt-BR")} / 2.000 caracteres`}
          </p>
        </div>
        <div className="form-actions">
          <Link
            className={`button secondary ${saving ? "disabled" : ""}`}
            href="/"
            aria-disabled={saving}
            tabIndex={saving ? -1 : undefined}
          >
            Cancelar
          </Link>
          <button className="button primary" type="submit" disabled={saving}>
            {saving ? "Salvando…" : task ? "Salvar alterações" : "Criar tarefa"}
          </button>
        </div>
      </form>
      <p className="form-note">
        Simples, assim. Você pode editar ou excluir a tarefa quando quiser.
      </p>
    </div>
  );
}

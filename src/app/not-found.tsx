import Link from "next/link";
export default function NotFound() {
  return (
    <div className="empty-state">
      <p className="eyebrow">PÁGINA NÃO ENCONTRADA</p>
      <h1>
        Não encontramos por aqui<span className="title-dot">.</span>
      </h1>
      <p>A tarefa pode ter sido excluída ou o endereço está incorreto.</p>
      <Link className="button primary" href="/">
        Voltar para tarefas
      </Link>
    </div>
  );
}

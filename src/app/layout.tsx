import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Tarefas | Artefact", template: "%s | Artefact" },
  description: "Um lugar simples para organizar suas tarefas.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>
        <header className="site-header">
          <div className="header-inner">
            <Link href="/" className="brand" aria-label="Artefact — início">
              <span className="brand-mark" aria-hidden="true">
                a.
              </span>{" "}
              artefact
              <span className="brand-divider" />{" "}
              <span className="brand-product">tarefas</span>
            </Link>
            <span className="header-caption">
              Um pouco mais de organização.
            </span>
          </div>
        </header>
        <main id="main-content">{children}</main>
        <footer>
          Feito para simplificar o seu dia.
          <span>Dados temporários · armazenados em memória</span>
        </footer>
      </body>
    </html>
  );
}

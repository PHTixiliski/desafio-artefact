import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Tasks | Artefact", template: "%s | Artefact" },
  description: "A simple place to organize your tasks.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-US">
      <body>
        <header className="site-header">
          <div className="header-inner">
            <Link href="/" className="brand" aria-label="Artefact — home">
              <span className="brand-mark" aria-hidden="true">
                a.
              </span>{" "}
              artefact
              <span className="brand-divider" />{" "}
              <span className="brand-product">tasks</span>
            </Link>
            <span className="header-caption">A little more organization.</span>
          </div>
        </header>
        <main id="main-content">{children}</main>
        <footer>
          Made to simplify your day.
          <span>Temporary data · stored in memory</span>
        </footer>
      </body>
    </html>
  );
}

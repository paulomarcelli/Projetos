/**
 * Link para fora da Iris (fontes, documentos, DOI). Abre em nova aba e avisa isso ao leitor de tela (B3 da auditoria).
 * O endereço vem do dado (fonte, documento, API): só `http:` e `https:` viram link; o resto (`javascript:`, `data:`,
 * relativo, malformado) aparece como texto (B4).
 */
import type { AnchorHTMLAttributes, ReactNode } from "react";

export function urlSegura(u: string | null | undefined): string | null {
  if (!u) return null;
  try {
    const url = new URL(u.trim());
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

export function LinkExterno({
  href,
  children,
  className,
  semLink,
  ...resto
}: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "target" | "rel"> & {
  href: string | null | undefined;
  children: ReactNode;
  /** Classe do texto quando o endereço não é seguro (padrão: a mesma do link). */
  semLink?: string;
}) {
  const seguro = urlSegura(href);
  if (!seguro) return <span className={semLink ?? className}>{children}</span>;
  return (
    <a {...resto} href={seguro} target="_blank" rel="noopener noreferrer" className={className}>
      {children}{" "}
      <span className="sr-only">(abre em nova aba)</span>
    </a>
  );
}

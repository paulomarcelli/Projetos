/**
 * O link de uma fonte citada. Se ela está na Base de conhecimento, abre o documento na página da citação, com o trecho
 * marcado; se só tem endereço na internet, abre lá fora. Sem um nem outro, fica o texto. Os dois abrem em outra aba: quem
 * confere uma fonte volta para a análise onde parou.
 */
import type { ReactNode } from "react";
import { Link } from "react-router";
import { ROTAS } from "../../config/rotas";
import { LinkExterno } from "./LinkExterno";

export function LinkDaFonte({
  fonte,
  trecho,
  children,
  className,
  semLink,
}: {
  fonte: { documento?: string; pagina?: number; url?: string };
  /** A citação literal, para o leitor marcar. */
  trecho?: string;
  children: ReactNode;
  className?: string;
  /** Classe do texto quando não há para onde ir (padrão: a mesma do link). */
  semLink?: string;
}) {
  if (!fonte.documento)
    return (
      <LinkExterno href={fonte.url} className={className} semLink={semLink}>
        {children}
      </LinkExterno>
    );
  return (
    <Link to={ROTAS.trechoDaFonte(fonte.documento, fonte.pagina, trecho)} target="_blank" className={className}>
      {children} <span className="sr-only">(abre em nova aba)</span>
    </Link>
  );
}

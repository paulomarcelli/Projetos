/** O caminho até um cenário: dentro da visão conversa + painel, ele abre no próprio painel; fora dela, na página dele. */
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { ROTAS } from "../../../config/rotas";
import type { Cenario } from "../../../types/cenario";
import { useResultado } from "../investigacao/contexto";
import { useVisao } from "./visao";

export function LinkCenario({ c, className, children, rotulo }: { c: Cenario; className: string; children: ReactNode; rotulo?: string }) {
  const { r } = useResultado();
  const visao = useVisao();
  if (visao)
    return (
      <button type="button" className={className} aria-label={rotulo} onClick={() => visao.abrirCenario(c.id)}>
        {children}
      </button>
    );
  return (
    <Link to={ROTAS.cenarioDaInvestigacao(r.id, c.id)} className={className} aria-label={rotulo}>
      {children}
    </Link>
  );
}

export function LinkExplorar({ c, texto = "Explorar", className = "" }: { c: Cenario; texto?: string; className?: string }) {
  return (
    <LinkCenario c={c} className={`hz-alvo inline-flex items-center gap-1 v3-link v3-legenda print:hidden ${className}`} rotulo={`${texto}: cenário ${c.id}, ${c.nome}`}>
      {texto}
      <ChevronRight size={15} aria-hidden="true" />
    </LinkCenario>
  );
}

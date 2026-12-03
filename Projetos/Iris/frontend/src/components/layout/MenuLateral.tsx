/**
 * Sidebar v3 (Figma 6:340): fixa e recolhível (264 → 72 px), sete destinos + Configurações embaixo e a prontidão real
 * da API (/health/ready: ponto + texto, nunca só cor). Item ativo: fundo recuo + traço de 3 px em tinta + semibold +
 * aria-current="page". Recolhida: só ícones, com tooltip (title) e aria-label; a marca vira o símbolo simplificado.
 * Abaixo de 1024 px o mesmo menu vai numa gaveta (LayoutDoApp).
 */
import { Activity, BookText, Folder, ListTree, PanelLeftClose, PanelLeftOpen, Plus, SlidersHorizontal, Waypoints, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { ROTAS } from "../../config/rotas";
import { PREVIA } from "../../config/env";
import { prontidao } from "../../services/api";
import { MarcaDaPlataforma } from "../common/Marca";
import { useMinhasInvestigacoes } from "../research/historico/hooks/useMinhasInvestigacoes";
import { useInterface } from "../../store/interface";

export interface DestinoDoMenu {
  id: string;
  rotulo: string;
  para: string;
  icone: LucideIcon;
  /** Outros endereços que também acendem este item. */
  tambem?: string[];
  exato?: boolean;
}

/** Os 5 destinos do menu (spec v3 §13.1, 30:322). "Visão geral" saiu: ela é a entrada, aberta pela marca e por
 *  "Nova investigação". */
export const DESTINOS: DestinoDoMenu[] = [
  { id: "investigacoes", rotulo: "Minhas investigações", para: ROTAS.investigacoes, icone: Folder, tambem: ["/app/conversas", ROTAS.favoritos] },
  { id: "mapa", rotulo: "Mapa de relações", para: ROTAS.relacoes, icone: Waypoints },
  { id: "monitoramento", rotulo: "Monitoramento", para: ROTAS.monitoramento, icone: Activity, tambem: [ROTAS.noticias] },
  { id: "tempo", rotulo: "Linha do tempo", para: ROTAS.linhaDoTempo, icone: ListTree },
  { id: "base", rotulo: "Base de conhecimento", para: ROTAS.base, icone: BookText },
];
const CONFIGURACOES: DestinoDoMenu = {
  id: "configuracoes",
  rotulo: "Configurações",
  para: ROTAS.configuracoes,
  icone: SlidersHorizontal,
  tambem: [ROTAS.ajuda, ROTAS.designSystem],
};

export function destinoAtivo(caminho: string): string | undefined {
  // A análise de uma investigação fica sob "Minhas investigações", mesmo quando abre o mapa embutido.
  if (caminho === ROTAS.inicio || caminho === `${ROTAS.inicio}/` || caminho.startsWith(ROTAS.novaComParametros)) return "nova";
  for (const d of [...DESTINOS, CONFIGURACOES]) {
    const alvos = [d.para, ...(d.tambem ?? [])];
    if (alvos.some((a) => (d.exato ? caminho === a || caminho === `${a}/` : caminho === a || caminho.startsWith(`${a}/`)))) return d.id;
  }
  return undefined;
}

// ------------------------------------------------------------------ prontidão real

type EstadoServico = { tipo: "verificando" } | { tipo: "pronto" } | { tipo: "parcial" } | { tipo: "fora" } | { tipo: "previa" };

function usePronto(): EstadoServico {
  const [estado, setEstado] = useState<EstadoServico>(PREVIA ? { tipo: "previa" } : { tipo: "verificando" });
  useEffect(() => {
    if (PREVIA) return;
    let vivo = true;
    prontidao()
      .then((p) => vivo && setEstado({ tipo: p.status === "ready" ? "pronto" : "parcial" }))
      .catch(() => vivo && setEstado({ tipo: "fora" }));
    return () => {
      vivo = false;
    };
  }, []);
  return estado;
}

const SERVICO: Record<EstadoServico["tipo"], { texto: string; ponto: string }> = {
  verificando: { texto: "Verificando o serviço…", ponto: "border border-v3-texto-3" },
  pronto: { texto: "Serviço disponível", ponto: "bg-v3-sucesso" },
  parcial: { texto: "Serviço parcial", ponto: "bg-v3-atencao" },
  fora: { texto: "Serviço fora do ar", ponto: "bg-v3-erro" },
  previa: { texto: "Prévia estática, sem servidor", ponto: "border border-v3-texto-3" },
};

function Prontidao({ recolhido }: { recolhido: boolean }) {
  const e = SERVICO[usePronto().tipo];
  return (
    <p title={recolhido ? e.texto : undefined} className={`m-0 flex items-center gap-2 pt-3 v3-legenda text-v3-texto-3 ${recolhido ? "justify-center" : "pl-3"}`}>
      <span aria-hidden="true" className={`inline-block size-2 shrink-0 rounded-full ${e.ponto}`} />
      <span className={recolhido ? "sr-only" : ""}>{e.texto}</span>
    </p>
  );
}

// ------------------------------------------------------------------ recentes (28:111)

const TIPO_RECENTE = { resultado: "", conversa: "conversa", rascunho: "rascunho" } as const;

function Recentes({ aoNavegar }: { aoNavegar?: () => void }) {
  const itens = useMinhasInvestigacoes().slice(0, 8);
  const { pathname, search } = useLocation();
  const { rascunhoAtivo } = useInterface();
  if (!itens.length) return null;
  return (
    <section aria-labelledby="titulo-recentes" className="mt-3 flex flex-col gap-0.5 border-t border-v3-linha pt-4">
      <h2 id="titulo-recentes" className="m-0 mb-1.5 px-3 v3-rotulo text-v3-texto-3">
        Recentes
      </h2>
      <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
        {itens.map((i) => {
          const ativo = `${pathname}${search}` === i.para || (i.tipo === "rascunho" && i.id === rascunhoAtivo) || (i.tipo !== "rascunho" && pathname === i.para);
          const tipo = TIPO_RECENTE[i.tipo];
          return (
            <li key={`${i.tipo}-${i.id}`}>
              <Link
                to={i.para}
                onClick={aoNavegar}
                title={i.titulo}
                aria-label={tipo ? `${i.titulo} (${tipo})` : i.titulo}
                aria-current={ativo ? "page" : undefined}
                className={`flex h-9 items-center gap-2 rounded-[10px] px-3 v3-legenda max-lg:h-11 ${ativo ? "bg-v3-recuo font-semibold text-v3-texto" : "text-v3-texto-2 hover:bg-v3-recuo hover:text-v3-texto"}`}
              >
                <span className="min-w-0 flex-1 truncate">{i.titulo}</span>
                {tipo && <span className="shrink-0 font-normal v3-dados text-v3-texto-3">{tipo}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
      <Link to={ROTAS.investigacoes} onClick={aoNavegar} className="mt-1 flex h-9 items-center px-3 v3-link v3-legenda max-lg:h-11">
        Ver todas
      </Link>
    </section>
  );
}

// ------------------------------------------------------------------ item

function Item({ d, ativo, recolhido, aoNavegar }: { d: DestinoDoMenu; ativo: boolean; recolhido: boolean; aoNavegar?: () => void }) {
  const Icone = d.icone;
  return (
    <li>
      <Link
        to={d.para}
        onClick={aoNavegar}
        aria-current={ativo ? "page" : undefined}
        aria-label={recolhido ? d.rotulo : undefined}
        title={recolhido ? d.rotulo : undefined}
        className={`relative flex h-10 items-center gap-3 rounded-[10px] v3-corpo transition-colors duration-150 max-lg:h-11 ${recolhido ? "justify-center px-0" : "px-3"} ${
          ativo ? "bg-v3-recuo font-semibold text-v3-texto" : "text-v3-texto-2 hover:bg-v3-recuo hover:text-v3-texto"
        }`}
      >
        {ativo && <span aria-hidden="true" className="absolute top-2.5 left-0 h-5 w-[3px] rounded-[2px] bg-v3-texto" />}
        <Icone size={20} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
        {!recolhido && <span className="truncate">{d.rotulo}</span>}
      </Link>
    </li>
  );
}

/**
 * `recolhido`: só os ícones (desktop). `aoAlternar`: o botão de recolher (só no desktop). `aoNavegar`: fecha a gaveta.
 */
export function MenuLateral({ recolhido = false, aoAlternar, aoNavegar }: { recolhido?: boolean; aoAlternar?: () => void; aoNavegar?: () => void }) {
  const { pathname } = useLocation();
  const ativo = destinoAtivo(pathname);
  return (
    <nav aria-label="Menu lateral" className={`flex h-full flex-col gap-1 overflow-x-hidden overflow-y-auto px-3 pt-5 pb-4`}>
      <div className={`flex items-center pb-5 ${recolhido ? "flex-col gap-4" : "justify-between pl-2"}`}>
        <Link to={ROTAS.inicio} onClick={aoNavegar} className="rounded-[2px]" aria-label="Iris, nova investigação">
          {recolhido ? <MarcaDaPlataforma simbolo altura={24} /> : <MarcaDaPlataforma altura={32} />}
        </Link>
        {aoAlternar && (
          <button
            type="button"
            onClick={aoAlternar}
            aria-label={recolhido ? "Expandir o menu lateral" : "Recolher o menu lateral"}
            aria-expanded={!recolhido}
            title={recolhido ? "Expandir o menu" : "Recolher o menu"}
            className="grid size-9 place-items-center rounded-[10px] text-v3-texto-2 hover:bg-v3-recuo hover:text-v3-texto"
          >
            {recolhido ? <PanelLeftOpen size={20} strokeWidth={1.75} aria-hidden="true" /> : <PanelLeftClose size={20} strokeWidth={1.75} aria-hidden="true" />}
          </button>
        )}
      </div>
      {/* Nova investigação em pílula: leva sempre à entrada vazia (a mesma tela da Visão geral). */}
      <Link
        to={ROTAS.inicio}
        onClick={aoNavegar}
        aria-label={recolhido ? "Nova investigação" : undefined}
        title={recolhido ? "Nova investigação" : undefined}
        aria-current={ativo === "nova" ? "page" : undefined}
        className={`mb-3 flex h-11 items-center gap-3 rounded-full border border-v3-linha-forte v3-legenda font-medium text-v3-texto hover:bg-v3-recuo ${recolhido ? "justify-center px-0" : "px-4"}`}
      >
        <Plus size={18} aria-hidden="true" className="shrink-0" />
        {!recolhido && <span>Nova investigação</span>}
      </Link>
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {DESTINOS.map((d) => (
          <Item key={d.id} d={d} ativo={ativo === d.id} recolhido={recolhido} aoNavegar={aoNavegar} />
        ))}
      </ul>
      {/* Recentes: até 8, mais recentes primeiro. Recolhido, a lista some. */}
      {!recolhido && <Recentes aoNavegar={aoNavegar} />}
      <div className="min-h-6 flex-1" />
      <ul className="m-0 list-none p-0">
        <Item d={CONFIGURACOES} ativo={ativo === CONFIGURACOES.id} recolhido={recolhido} aoNavegar={aoNavegar} />
      </ul>
      <Prontidao recolhido={recolhido} />
    </nav>
  );
}

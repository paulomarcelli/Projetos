/**
 * Barra superior v3 (Figma, todas as telas): trilha (onde a pessoa está), busca na base de conhecimento (a API real:
 * leva à lista da base filtrada; "/" foca o campo), tema e, quando a página tem chat (análise e cenário), o botão que
 * abre e fecha o painel. Abaixo de 1024 px, o botão de menu abre a gaveta.
 */
import { Menu, MessageSquare, PanelRight, Plus, Search } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type Ref } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { ROTAS } from "../../config/rotas";
import { useInterface, chat, type ItemDaTrilha } from "../../store/interface";
import { BotaoTema } from "../common/SeletorTema";
import { MarcaDaPlataforma } from "../common/Marca";
import { DESTINOS, destinoAtivo } from "./MenuLateral";

type Props = {
  ref?: Ref<HTMLElement>;
  desktop: boolean;
  gavetaAberta: boolean;
  aoAbrirGaveta: () => void;
};

const ROTULOS_EXTRAS: Record<string, string> = { configuracoes: "Configurações" };
const FILHAS_DE_CONFIGURACOES: Record<string, string> = { [ROTAS.ajuda]: "Ajuda", [ROTAS.designSystem]: "Sistema de design" };

function trilhaPadrao(caminho: string): ItemDaTrilha[] {
  const id = destinoAtivo(caminho);
  const d = DESTINOS.find((x) => x.id === id);
  const rotulo = d?.rotulo ?? (id ? ROTULOS_EXTRAS[id] : undefined);
  // Ajuda e Design system moram sob Configurações no menu; a trilha diz onde a pessoa está de fato (rev7: dizia só
  // "Configurações" na página de Ajuda).
  if (caminho.startsWith(ROTAS.favoritos)) return [{ rotulo: "Iris", para: ROTAS.inicio }, { rotulo: "Favoritos" }];
  const filha = FILHAS_DE_CONFIGURACOES[caminho.replace(/\/$/, "")];
  if (filha) return [{ rotulo: "Iris", para: ROTAS.inicio }, { rotulo: "Configurações", para: ROTAS.configuracoes }, { rotulo: filha }];
  return rotulo ? [{ rotulo: "Iris", para: ROTAS.inicio }, { rotulo }] : [{ rotulo: "Iris" }];
}

function Busca() {
  const navegar = useNavigate();
  const [q, setQ] = useState("");
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const alvo = e.target as HTMLElement | null;
      if (alvo && (alvo.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName))) return;
      e.preventDefault();
      campo.current?.focus();
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, []);
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const termo = q.trim();
    navegar(termo ? `${ROTAS.base}?q=${encodeURIComponent(termo)}` : ROTAS.base);
  };
  return (
    <form role="search" onSubmit={enviar} className="relative hidden w-[min(280px,30vw)] md:block">
      <label htmlFor="busca-base" className="sr-only">
        Buscar na base de conhecimento
      </label>
      <Search size={16} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-v3-texto-3" />
      <input
        ref={campo}
        id="busca-base"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar na base…"
        className="h-9 w-full rounded-[10px] border border-v3-linha-forte bg-v3-elevada pr-7 pl-8 v3-legenda text-v3-texto placeholder:text-v3-texto-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-v3-foco"
      />
      <kbd aria-hidden="true" className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 v3-dados text-v3-texto-3">
        /
      </kbd>
    </form>
  );
}

export function Cabecalho({ ref, desktop, gavetaAberta, aoAbrirGaveta }: Props) {
  const { pathname } = useLocation();
  const { trilha, chatDisponivel, chatAberto, barraLimpa, painel } = useInterface();
  const itens = trilha ?? trilhaPadrao(pathname);
  return (
    <header
      ref={ref}
      className={`hz-topo hz-topo-alinhado sticky top-0 z-30 flex h-16 items-center gap-3 border-b print:hidden max-md:h-14 ${barraLimpa ? "border-transparent" : "border-v3-linha"}`}
    >
      {!desktop && (
        <button
          type="button"
          className="-ml-1 grid size-11 shrink-0 place-items-center rounded-[10px] text-v3-texto hover:bg-v3-recuo"
          aria-label="Abrir navegação"
          aria-expanded={gavetaAberta}
          onClick={aoAbrirGaveta}
        >
          <Menu size={20} strokeWidth={1.75} aria-hidden="true" />
        </button>
      )}
      {/* Entrada estilo chat, no celular: a marca no lugar da trilha (M1). */}
      {!desktop && barraLimpa && itens.length === 0 && (
        <Link to={ROTAS.inicio} aria-label="Iris, nova investigação" className="rounded-[2px]">
          <MarcaDaPlataforma altura={24} />
        </Link>
      )}
      <nav aria-label="Trilha" className={`min-w-0 flex-1 ${painel && !painel.aberto ? "max-md:invisible" : ""}`}>
        <ol className="m-0 flex min-w-0 list-none items-center gap-2 p-0 v3-legenda">
          {itens.map((it, i) => {
            const fim = i === itens.length - 1;
            return (
              <li key={`${it.rotulo}-${i}`} className={`flex min-w-0 items-center gap-2 ${fim ? "" : "max-md:hidden"}`}>
                {it.para && !fim ? (
                  <Link to={it.para} className="truncate py-1 text-v3-texto-3 hover:text-v3-texto hover:underline">
                    {it.rotulo}
                  </Link>
                ) : (
                  <span aria-current={fim ? "page" : undefined} className={`truncate ${fim ? "font-medium text-v3-texto" : "text-v3-texto-3"}`}>
                    {it.rotulo}
                  </span>
                )}
                {!fim && (
                  <span aria-hidden="true" className="text-v3-texto-3">
                    /
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      {!barraLimpa && <Busca />}
      {!barraLimpa && (
        <Link to={ROTAS.base} aria-label="Buscar na base de conhecimento" className="grid size-11 place-items-center rounded-[10px] text-v3-texto-2 hover:bg-v3-recuo md:hidden">
          <Search size={18} aria-hidden="true" />
        </Link>
      )}
      {/* Painel da análise fechado: o chip reabre onde estava (spec §14.3, P6). */}
      {painel && !painel.aberto && (
        <button
          type="button"
          onClick={painel.reabrir}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-v3-linha-forte px-3.5 v3-legenda font-medium text-v3-texto hover:bg-v3-recuo max-md:h-11"
          aria-label={`Abrir a análise em ${painel.rotulo}`}
        >
          <PanelRight size={16} aria-hidden="true" />
          Análise <span className="font-normal v3-dados text-v3-texto-3">{painel.rotulo}</span>
        </button>
      )}
      {barraLimpa && itens.length > 0 && !desktop ? (
        <Link to={ROTAS.inicio} aria-label="Nova investigação" className="grid size-11 shrink-0 place-items-center rounded-[10px] text-v3-texto hover:bg-v3-recuo">
          <Plus size={22} aria-hidden="true" />
        </Link>
      ) : (
        <div className="flex shrink-0 items-center">
          <BotaoTema />
        </div>
      )}
      {chatDisponivel && (
        <button
          type="button"
          onClick={chat.alternar}
          aria-expanded={chatAberto}
          aria-controls="chat-contextual"
          className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-[10px] border px-3 v3-legenda font-medium text-v3-texto max-md:size-11 max-md:justify-center max-md:px-0 ${
            chatAberto ? "border-transparent bg-v3-recuo" : "border-v3-linha-campo hover:bg-v3-recuo"
          }`}
        >
          <MessageSquare size={18} strokeWidth={1.75} aria-hidden="true" />
          <span className="max-md:sr-only">Chat</span>
        </button>
      )}
    </header>
  );
}

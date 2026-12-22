/**
 * Configurações (Figma 14:1552): aparência, leitura e preferências, guardadas neste navegador (store/preferencias.ts):
 * tema (claro, escuro, sistema), tamanho do texto com prévia, movimento, menu lateral e chat por padrão. Depois, o
 * acervo, a conta (ainda sem serviço, dito assim), o estado do sistema (/health/ready) e as referências.
 */
import { ChevronRight, RotateCw } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { autenticacao, situacao, type Situacao } from "../../services/autenticacao";
import { IndicadorDeslizante, useIndicadorDeslizante } from "../../components/ui/indicador-deslizante";
import { CabecalhoDePagina } from "../../components/layout/CabecalhoDePagina";
import { EstadoV3 } from "../../components/v3/primitivos";
import { MARCA } from "../../config/marca";
import { ROTAS } from "../../config/rotas";
import { useDados } from "../../hooks/useDados";
import { prontidao } from "../../services/api";
import {
  ajustarMenu,
  escolherChatPadrao,
  escolherMovimento,
  escolherTema,
  escolherTexto,
  usePreferencias,
  type PreferenciaMovimento,
  type PreferenciaTema,
  type TamanhoTexto,
} from "../../store/preferencias";

/** Segmentado v3 como grupo de rádio: Tab entra no marcado; setas trocam. */
function Segmentado<T extends string>({ rotulo, valor, opcoes, aoEscolher }: { rotulo: string; valor: T; opcoes: { id: T; rotulo: string }[]; aoEscolher: (v: T) => void }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const teclado = (e: KeyboardEvent, i: number) => {
    const passo = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!passo) return;
    e.preventDefault();
    const alvo = (i + passo + opcoes.length) % opcoes.length;
    aoEscolher(opcoes[alvo].id);
    refs.current[alvo]?.focus();
  };
  const trilho = useIndicadorDeslizante<HTMLDivElement>(valor);
  return (
    <div ref={trilho} role="radiogroup" aria-label={rotulo} className="v3-segmentado hz-trilho max-w-full flex-wrap">
      <IndicadorDeslizante />
      {opcoes.map((o, i) => (
        <button
          key={o.id}
          ref={(el) => void (refs.current[i] = el)}
          type="button"
          role="radio"
          aria-checked={valor === o.id}
          tabIndex={valor === o.id ? 0 : -1}
          onClick={() => aoEscolher(o.id)}
          onKeyDown={(e) => teclado(e, i)}
        >
          {o.rotulo}
        </button>
      ))}
    </div>
  );
}

function Linha({ titulo, descricao, children, id }: { titulo: string; descricao: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section aria-labelledby={id} className="grid gap-4 border-b border-v3-linha py-5 md:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] md:gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
      <div className="flex flex-col gap-1">
        <h3 id={id} className="m-0 v3-corpo font-semibold text-v3-texto">
          {titulo}
        </h3>
        <p className="m-0 max-w-[46ch] v3-legenda text-v3-texto-2">{descricao}</p>
      </div>
      <div className="flex min-w-0 flex-col items-start gap-4">{children}</div>
    </section>
  );
}

/** Um grupo de ajustes: o nome à esquerda no desktop, os ajustes à direita. */
function Grupo({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid border-t border-v3-linha-forte pt-5 xl:grid-cols-[13rem_minmax(0,1fr)] xl:gap-x-8">
      <h2 id={id} className="m-0 v3-secao text-v3-texto xl:pt-4">
        {titulo}
      </h2>
      <div className="min-w-0 [&>section:last-child]:border-b-0">{children}</div>
    </section>
  );
}

const NOMES: Record<string, string> = { database: "Banco de dados (PostgreSQL)", pgvector: "Extensão pgvector", llm: "Modelo de linguagem (opcional)" };
const ESTADOS: Record<string, { texto: string; ponto: string }> = {
  ok: { texto: "Operacional", ponto: "bg-v3-sucesso" },
  configured: { texto: "Configurado", ponto: "bg-v3-sucesso" },
  unavailable: { texto: "Indisponível", ponto: "bg-v3-erro" },
  missing: { texto: "Ausente: rode as migrações", ponto: "bg-v3-erro" },
  not_configured: { texto: "Não configurado", ponto: "border border-v3-texto-3" },
  previa: { texto: "Não conectado (prévia estática)", ponto: "border border-v3-texto-3" },
};

function EstadoDoSistema() {
  const estado = useDados(prontidao, []);
  if (estado.tipo === "carregando") return <EstadoV3 tipo="carregando" titulo="Verificando o serviço" moldura={false} />;
  if (estado.tipo === "erro")
    return (
      <EstadoV3
        tipo="erro"
        titulo="API indisponível"
        acao={
          <button type="button" className="v3-botao v3-botao-secundario v3-botao-pequeno" onClick={estado.recarregar}>
            Tentar de novo
          </button>
        }
      >
        {estado.erro.message}
      </EstadoV3>
    );
  return (
    <div className="flex w-full flex-col gap-2">
      <dl className="m-0 w-full">
        {Object.entries({ ...estado.dados.checks, ...(estado.dados.optional ?? {}) }).map(([k, v]) => {
          const e = ESTADOS[v] ?? { texto: v, ponto: "border border-v3-texto-3" };
          return (
            <div key={k} className="flex items-center justify-between gap-4 border-b border-v3-linha py-2.5">
              <dt className="v3-legenda text-v3-texto">{NOMES[k] ?? k}</dt>
              <dd className="m-0 flex items-center gap-2 v3-legenda text-v3-texto-2">
                <span aria-hidden="true" className={`inline-block size-2 rounded-full ${e.ponto}`} />
                {e.texto}
              </dd>
            </div>
          );
        })}
      </dl>
      <div className="flex items-center gap-3">
        <span className="v3-dados text-v3-texto-3">GET /health/ready</span>
        <button type="button" className="v3-botao v3-botao-fantasma v3-botao-pequeno" onClick={estado.recarregar}>
          <RotateCw size={14} aria-hidden="true" />
          Verificar de novo
        </button>
      </div>
    </div>
  );
}

export function PaginaConfiguracoes() {
  const { tema, texto, movimento, menu, chatPadrao } = usePreferencias();
  return (
    <div className="flex flex-col gap-10">
      <CabecalhoDePagina titulo="Configurações">
        Aparência, leitura e preferências. Ficam guardadas neste navegador.
      </CabecalhoDePagina>

      <Grupo id="grupo-leitura" titulo="Aparência e leitura">
        <Linha id="cfg-tema" titulo="Tema" descricao={'Claro e escuro desenhados separadamente. "Sistema" segue o aparelho. A impressão e o PDF saem sempre no claro.'}>
          <Segmentado<PreferenciaTema>
            rotulo="Tema de cor"
            valor={tema}
            aoEscolher={(t) => escolherTema(t)}
            opcoes={[
              { id: "claro", rotulo: "Claro" },
              { id: "escuro", rotulo: "Escuro" },
              { id: "sistema", rotulo: "Sistema" },
            ]}
          />
        </Linha>
        <Linha id="cfg-texto" titulo="Tamanho do texto" descricao="Aumenta o texto sem mudar o tamanho dos espaços, dos ícones e do mapa.">
          <Segmentado<TamanhoTexto>
            rotulo="Tamanho do texto"
            valor={texto}
            aoEscolher={escolherTexto}
            opcoes={[
              { id: "padrao", rotulo: "Padrão" },
              { id: "confortavel", rotulo: "Confortável" },
              { id: "ampliada", rotulo: "Ampliada" },
            ]}
          />
          <div className="w-full rounded-[8px] border border-v3-linha bg-v3-superficie p-4" role="group" aria-label="Prévia do tamanho do texto">
            <p className="m-0 mb-2 v3-rotulo text-v3-texto-3">Prévia</p>
            <p className="m-0 v3-sintese text-v3-texto">A integração tende a avançar por acordos setoriais.</p>
            <p className="m-0 mt-1 v3-leitura text-v3-texto-2">Texto corrido em {texto === "padrao" ? 17 : texto === "confortavel" ? 19 : 21} px. Os títulos crescem junto.</p>
          </div>
        </Linha>
        <Linha id="cfg-movimento" titulo="Movimento" descricao="Transições curtas explicam de onde as coisas vêm. Você pode desligar.">
          <Segmentado<PreferenciaMovimento>
            rotulo="Movimento"
            valor={movimento}
            aoEscolher={escolherMovimento}
            opcoes={[
              { id: "sistema", rotulo: "Seguir o sistema" },
              { id: "reduzido", rotulo: "Reduzir sempre" },
            ]}
          />
        </Linha>
      </Grupo>
      <Grupo id="grupo-trabalho" titulo="Área de trabalho">
        <Linha id="cfg-menu" titulo="Menu lateral" descricao="Começar com o menu aberto ou só com ícones (telas largas).">
          <Segmentado<"expandido" | "recolhido">
            rotulo="Menu lateral"
            valor={menu.recolhido ? "recolhido" : "expandido"}
            aoEscolher={(v) => ajustarMenu({ recolhido: v === "recolhido" })}
            opcoes={[
              { id: "expandido", rotulo: "Expandido" },
              { id: "recolhido", rotulo: "Recolhido" },
            ]}
          />
        </Linha>
        <Linha id="cfg-chat" titulo="Chat da investigação" descricao="Em telas largas, o chat pode abrir junto com a análise.">
          <div className="flex items-center gap-3 v3-legenda text-v3-texto">
            <button
              type="button"
              role="switch"
              aria-checked={chatPadrao}
              aria-labelledby="rotulo-chat-padrao"
              onClick={() => escolherChatPadrao(!chatPadrao)}
              className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors ${chatPadrao ? "border-v3-primario bg-v3-primario" : "border-v3-linha-campo bg-v3-recuo"}`}
            >
              <span aria-hidden="true" className={`absolute top-0.5 left-0 size-[18px] rounded-full transition-transform ${chatPadrao ? "translate-x-[22px] bg-v3-sobre-primario" : "translate-x-0.5 bg-v3-texto-2"}`} />
            </button>
            <span id="rotulo-chat-padrao">Abrir o chat por padrão</span>
          </div>
        </Linha>
        <Linha id="cfg-acervo" titulo="Acervo" descricao="Documentos da base e envio de arquivos.">
          <Link to={ROTAS.acervo} className="inline-flex min-h-11 items-center gap-1 v3-link v3-legenda md:min-h-6">
            Gerenciar acervo
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </Linha>
      </Grupo>
      <Grupo id="grupo-conta" titulo="Conta e sistema">
        <Linha id="cfg-conta" titulo="Conta" descricao="Entrar, sair e dados da conta.">
          <ContaAtual />
        </Linha>
        <Linha id="cfg-sistema" titulo="Estado do sistema" descricao="O que a API responde agora, sem estimativa.">
          <EstadoDoSistema />
        </Linha>
        <Linha id="cfg-sobre" titulo="Sobre" descricao={MARCA.descritor}>
          <p className="m-0 v3-legenda text-v3-texto-2">{MARCA.conceito}</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link to={ROTAS.ajuda} className="inline-flex min-h-11 items-center gap-1 v3-link v3-legenda md:min-h-6">
              Ajuda e metodologia
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
            <Link to={ROTAS.designSystem} className="inline-flex min-h-11 items-center gap-1 v3-link v3-legenda md:min-h-6">
              Design system
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </Linha>
      </Grupo>
    </div>
  );
}

/**
 * A conta com a sessão de agora (GET /auth/eu): quem entrou e o botão de sair; sem sessão, o link para entrar; sem
 * servidor, diz isso. Nada inventado: o nome e o e-mail vêm do servidor.
 */
function ContaAtual() {
  const navegar = useNavigate();
  const [estado, setEstado] = useState<{ tipo: "carregando" } | { tipo: "pronto"; s: Situacao | null }>({ tipo: "carregando" });
  const [saindo, setSaindo] = useState(false);
  const [erro, setErro] = useState("");
  useEffect(() => {
    let vivo = true;
    void situacao().then((s) => vivo && setEstado({ tipo: "pronto", s }));
    return () => {
      vivo = false;
    };
  }, []);
  if (estado.tipo === "carregando") return <p className="m-0 v3-legenda text-v3-texto-3">Verificando a sessão…</p>;
  const u = estado.s?.usuario;
  if (!estado.s)
    return <p className="m-0 v3-legenda text-v3-texto-2">Não foi possível falar com o servidor agora. Rascunhos e conversas continuam neste navegador.</p>;
  if (!u)
    return (
      <p className="m-0 v3-legenda text-v3-texto-2">
        Você não entrou numa conta.{" "}
        <Link to={ROTAS.entrar} className="v3-link">
          Entrar
        </Link>
      </p>
    );
  const sair = async () => {
    setSaindo(true);
    setErro("");
    const r = await autenticacao.sair();
    setSaindo(false);
    if (r.tipo === "ok") return navegar(ROTAS.entrar);
    setErro("Não foi possível sair agora. Tente de novo.");
  };
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <p className="m-0 flex min-w-0 flex-col v3-legenda">
        <span className="v3-corpo text-v3-texto">{u.nome}</span>
        <span className="break-all text-v3-texto-2">{u.email}</span>
      </p>
      <button type="button" className="v3-botao v3-botao-secundario v3-botao-pequeno" onClick={sair} disabled={saindo}>
        {saindo ? "Saindo…" : "Sair"}
      </button>
      {erro && (
        <p role="alert" className="m-0 w-full v3-legenda text-v3-erro">
          {erro}
        </p>
      )}
    </div>
  );
}

/**
 * Visão geral (/app, Figma 7:2 e 7:243): o ponto de entrada do trabalho. Boas-vindas editoriais (sem nome: ainda não há
 * contas), a pergunta inicial que leva à Nova investigação, exemplos, o que está em andamento, as investigações
 * recentes pelo eixo prospectivo, o monitoramento (ainda sem fonte de dados), a base de conhecimento (contagem real da
 * API) e a atividade recente deste navegador. Nada é inventado: sem dados, estados vazios que dizem o que fazer.
 */
import { ChevronRight, CirclePlus } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { ROTAS } from "../../config/rotas";
import { useDados } from "../../hooks/useDados";
import { useRascunhos } from "../../hooks/useArmazenamentoLocal";
import { useConversas } from "../../components/analysis/conversa/historico";
import { useMinhasInvestigacoes } from "../../components/research/historico/hooks/useMinhasInvestigacoes";
import { LinhaDeInvestigacao } from "../../components/v3/LinhaDeInvestigacao";
import { EstadoV3, Grafismo, TituloDeBloco } from "../../components/v3/primitivos";
import { listarDocumentos } from "../../services/api";
import { quando } from "../../utils/data";

/** Exemplos de partida do brief (só formulações de pergunta; nenhuma afirma um fato). */
export const EXEMPLOS_DE_PARTIDA = [
  { curto: "Impactos de uma eleição na política externa", pergunta: "Quais seriam os impactos internacionais de uma vitória de determinado candidato nas eleições?" },
  { curto: "China, EUA e o Brasil", pergunta: "Como uma escalada de tensões entre China e Estados Unidos poderia afetar o Brasil?" },
  { curto: "Cenários da integração sul-americana", pergunta: "Quais são os possíveis cenários para a integração econômica sul-americana?" },
];

const HOJE = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" });

function CartaoLateral({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section aria-label={titulo} className="flex flex-col gap-3 rounded-[8px] border border-v3-linha bg-v3-superficie p-5">
      <h2 className="m-0 v3-subtitulo text-v3-texto">{titulo}</h2>
      {children}
    </section>
  );
}

function Base() {
  const estado = useDados(() => listarDocumentos({ limit: 1 }), []);
  return (
    <CartaoLateral titulo="Base de conhecimento">
      {estado.tipo === "carregando" && (
        <p role="status" className="m-0 v3-legenda text-v3-texto-3">
          Consultando a base…
        </p>
      )}
      {estado.tipo === "erro" && (
        <div role="alert" className="flex flex-col gap-2">
          <p className="m-0 v3-legenda text-v3-texto-2">{estado.erro.message}</p>
          <button type="button" className="w-fit v3-link v3-legenda" onClick={estado.recarregar}>
            Tentar de novo
          </button>
        </div>
      )}
      {estado.tipo === "ok" &&
        (estado.dados.total > 0 ? (
          <p className="m-0 flex items-baseline gap-2">
            <span className="font-serifa text-[1.875rem] leading-none text-v3-texto tabular-nums">{estado.dados.total}</span>
            <span className="v3-legenda text-v3-texto-2">{estado.dados.total === 1 ? "documento na base" : "documentos na base"}</span>
          </p>
        ) : (
          <p className="m-0 v3-legenda text-v3-texto-2">A base ainda está vazia. As análises citam só o que estiver aqui: comece enviando um documento.</p>
        ))}
      <div className="flex flex-wrap gap-2 pt-1">
        <Link to={ROTAS.acervo} className="v3-botao v3-botao-secundario v3-botao-pequeno">
          Enviar documento
        </Link>
        <Link to={ROTAS.base} className="v3-botao v3-botao-fantasma v3-botao-pequeno">
          Abrir a base
        </Link>
      </div>
    </CartaoLateral>
  );
}

function Atividade() {
  const conversas = useConversas();
  const { rascunhos } = useRascunhos();
  const itens = useMemo(
    () =>
      [
        ...conversas.flatMap((c) => c.turnos.map((t) => ({ data: t.criadoEm, texto: `Você perguntou: ${t.pergunta}`, para: c.canal === "analise" && c.investigacaoId ? ROTAS.investigacao(c.investigacaoId) : ROTAS.conversa(c.id) }))),
        ...rascunhos.map((r) => ({ data: r.atualizadoEm, texto: `Rascunho salvo: ${r.pergunta}`, para: ROTAS.rascunho(r.id) })),
      ]
        .sort((a, b) => b.data.localeCompare(a.data))
        .slice(0, 4),
    [conversas, rascunhos],
  );
  return (
    <CartaoLateral titulo="Atividade recente">
      {itens.length ? (
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {itens.map((i) => (
            <li key={i.data + i.texto} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3">
              <span className="v3-dados text-v3-texto-3">{quando(i.data)}</span>
              <Link to={i.para} className="line-clamp-2 v3-legenda text-v3-texto hover:underline">
                {i.texto}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 v3-legenda text-v3-texto-3">Nada ainda. Perguntas, rascunhos e conversas deste navegador aparecem aqui.</p>
      )}
    </CartaoLateral>
  );
}

export function PaginaVisaoGeral() {
  const [params] = useSearchParams();
  const navegar = useNavigate();
  const [pergunta, setPergunta] = useState("");
  const itens = useMinhasInvestigacoes();
  // A pergunta trazida da landing (?pergunta=) vai direto para a Nova investigação, no campo, sem ser enviada.
  const daLanding = params.get("pergunta");
  if (daLanding) return <Navigate to={`${ROTAS.novaComParametros}?pergunta=${encodeURIComponent(daLanding.slice(0, 600))}`} replace />;

  const andamento = itens.filter((i) => i.emAndamento);
  const recentes = itens.filter((i) => !i.emAndamento).slice(0, 4);
  const comecar = (e?: FormEvent) => {
    e?.preventDefault();
    const p = pergunta.trim();
    navegar(p ? `${ROTAS.novaComParametros}?pergunta=${encodeURIComponent(p)}` : ROTAS.novaComParametros);
  };

  return (
    <div className="flex flex-col gap-10">
      <header className="relative flex flex-col gap-3">
        <div aria-hidden="true" className="pointer-events-none absolute -top-6 right-0 hidden opacity-70 xl:block">
          <Grafismo nome="cabecalho" largura={640} />
        </div>
        <p className="relative m-0 flex items-center gap-3 v3-rotulo text-v3-texto-3">
          <span className="v3-fio" aria-hidden="true" />
          {HOJE.format(new Date())}
        </p>
        <h1 className="relative m-0 v3-manchete text-v3-texto">O que você quer investigar hoje?</h1>
        <p className="relative m-0 max-w-[46rem] v3-leitura text-v3-texto-2">
          Faça uma pergunta sobre o futuro de um tema internacional. A Iris ajuda a definir o recorte, os atores e o horizonte, e monta os futuros possíveis com as fontes da base.
        </p>
      </header>

      <form onSubmit={comecar} className="flex max-w-[50rem] flex-col gap-3 rounded-[8px] border border-v3-linha-campo bg-v3-elevada p-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-v3-foco sm:p-5">
        <label htmlFor="pergunta-inicial" className="sr-only">
          Sua pergunta
        </label>
        <textarea
          id="pergunta-inicial"
          rows={2}
          value={pergunta}
          onChange={(e) => setPergunta(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) comecar(e);
          }}
          placeholder="Ex.: Como uma escalada de tensões entre China e Estados Unidos poderia afetar o Brasil?"
          className="w-full resize-none bg-transparent v3-leitura text-v3-texto outline-none placeholder:text-v3-texto-3"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="v3-legenda text-v3-texto-3">Enter para começar · a Iris faz até 5 perguntas curtas</span>
          <button type="submit" className="v3-botao v3-botao-primario">
            <CirclePlus size={18} aria-hidden="true" />
            Nova investigação prospectiva
          </button>
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <span className="v3-legenda text-v3-texto-2">Comece por um exemplo:</span>
        {EXEMPLOS_DE_PARTIDA.map((x) => (
          <button key={x.curto} type="button" className="v3-pilula" onClick={() => setPergunta(x.pergunta)}>
            {x.curto}
          </button>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-10">
          <section aria-labelledby="andamento" className="flex flex-col gap-4">
            <div className="border-b border-v3-linha pb-3">
              <TituloDeBloco id="andamento">Em andamento</TituloDeBloco>
            </div>
            {andamento.length ? (
              <ul className="m-0 list-none p-0">
                {andamento.map((i) => (
                  <LinhaDeInvestigacao key={i.id} item={i} />
                ))}
              </ul>
            ) : (
              <EstadoV3 titulo="Nada em processamento agora">Quando você iniciar uma investigação, o andamento dela aparece aqui, etapa por etapa.</EstadoV3>
            )}
          </section>

          <section aria-labelledby="recentes" className="flex flex-col gap-4">
            <div className="flex items-end justify-between gap-4 border-b border-v3-linha pb-3">
              <TituloDeBloco id="recentes">Recentes</TituloDeBloco>
              {itens.length > 0 && (
                <Link to={ROTAS.investigacoes} className="inline-flex items-center gap-1 v3-link v3-legenda">
                  Minhas investigações
                  <ChevronRight size={16} aria-hidden="true" />
                </Link>
              )}
            </div>
            {recentes.length ? (
              <ul className="m-0 list-none p-0">
                {recentes.map((i) => (
                  <LinhaDeInvestigacao key={i.id} item={i} />
                ))}
              </ul>
            ) : (
              <EstadoV3
                titulo="Nenhuma investigação ainda"
                acao={
                  <Link to={ROTAS.novaComParametros} className="v3-botao v3-botao-secundario v3-botao-pequeno">
                    Nova investigação prospectiva
                  </Link>
                }
              >
                Suas perguntas, rascunhos e análises ficam neste navegador e aparecem aqui, com o horizonte e os futuros de cada uma.
              </EstadoV3>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-5" aria-label="Painéis de apoio">
          <CartaoLateral titulo="Monitoramento">
            <p className="m-0 v3-legenda text-v3-texto-2">
              Ainda não há acompanhamento ligado. Quando o monitoramento estiver ativo, os eventos ligados às suas investigações aparecem aqui.
            </p>
            <Link to={ROTAS.monitoramento} className="inline-flex w-fit items-center gap-1 v3-link v3-legenda">
              Saiba como vai funcionar
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
          </CartaoLateral>
          <Base />
          <Atividade />
        </aside>
      </div>
    </div>
  );
}

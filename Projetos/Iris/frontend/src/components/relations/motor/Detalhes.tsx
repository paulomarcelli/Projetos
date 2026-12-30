/**
 * A parte escrita do mapa de relações: a lista, o detalhe de uma ligação e o detalhe de um país ou organização. É a
 * mesma informação do desenho, em palavras, e o único lugar onde aparecem as fontes.
 */
import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import type { Vista } from "../../../types/cenario";
import type { FonteDaRelacao } from "../../../types/grafo";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import { LinkDaFonte } from "../../common/LinkDaFonte";
import { implicacaoDoAtor } from "../../analysis/v3/prospectiva";
import { ChipEpistemico } from "../../v3/primitivos";
import { dataCurta, infoDoPais, NOME_DO_TIPO, parDe } from "./dados";
import { DiscoDaLigacao, GlifoDaMudanca, GlifoDoTipo } from "./Glifos";
import { FAMILIA, nomeDoPar, paresRepetidos, rotuloCompleto, rotuloDaLigacao, SENTIDO_DO_TIPO, VISTAS, type EstadoDaLigacao, type LigacaoNaVista, type No, type Rede } from "./rede";

const NOME_DA_VISTA: Record<Vista, string> = { presente: "Hoje", A: "Em A", B: "Em B", C: "Em C" };
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** O que muda, em palavras, com o símbolo e a cor do cenário. */
function SeloDaMudanca({ e, vista }: { e: EstadoDaLigacao; vista: Vista }) {
  if (!e.mudanca) return null;
  const muda = e.mudanca !== "mantida";
  return (
    <span className="mapa-rel-selo" data-vista={vista} data-muda={muda || undefined}>
      <GlifoDaMudanca mudanca={e.mudanca} tamanho={13} />
      {muda ? maiuscula(rotuloDaLigacao(e)) : "Segue como hoje"}
    </span>
  );
}

/** Uma linha só: o símbolo, quem com quem e, mais claro, o que é (hoje) ou o que muda (no cenário). */
function ItemDaLista({ x, vista, rede, repetido = false, onAbrir }: { x: LigacaoNaVista; vista: Vista; rede: Rede; repetido?: boolean; onAbrir: () => void }) {
  return (
    <button type="button" className="mapa-rel-item" data-ligacao={x.l.id} data-vista={vista} data-muda={x.muda || undefined} data-tom={x.e.mudanca ? undefined : FAMILIA[x.e.tipo]} onClick={onAbrir}>
      {x.muda ? <GlifoDaMudanca mudanca={x.e.mudanca!} tamanho={15} /> : <GlifoDoTipo tipo={x.e.tipo} tamanho={15} />}
      <span className="mapa-rel-item-par">{nomeDoPar(rede, x.l, x.e, "curto")}</span>
      <span className="mapa-rel-item-que">{x.muda ? (repetido ? rotuloCompleto(x.e) : rotuloDaLigacao(x.e)) : NOME_DO_TIPO[x.e.tipo].toLowerCase()}</span>
    </button>
  );
}

/** Um país, um bloco ou um ator interno diz a quem a relação pertence: a lista agrupa por isso em Hoje. */
function grupoDa(x: LigacaoNaVista, rede: Rede): "paises" | "blocos" | "dentro" {
  const especies = [x.l.de, x.l.para].map((id) => rede.nos.find((n) => n.id === id)?.especie);
  if (especies.includes("interno")) return "dentro";
  return especies.every((s) => s === "pais") ? "paises" : "blocos";
}

function gruposDaLista(itens: LigacaoNaVista[], vista: Vista, rede: Rede): { nome: string; itens: LigacaoNaVista[] }[] {
  const internos = [...new Set(rede.nos.filter((n) => n.especie === "interno").map((n) => infoDoPais(n.pais!)?.nome))].filter(Boolean);
  const grupos =
    vista === "presente"
      ? [
          { nome: "Entre países", itens: itens.filter((x) => grupoDa(x, rede) === "paises") },
          { nome: "Com blocos e organizações", itens: itens.filter((x) => grupoDa(x, rede) === "blocos") },
          { nome: internos.length === 1 ? "Com atores de dentro do país" : "Com atores internos", itens: itens.filter((x) => grupoDa(x, rede) === "dentro") },
        ]
      : [
          { nome: "O que muda", itens: itens.filter((x) => x.muda) },
          { nome: "Segue como hoje", itens: itens.filter((x) => !x.muda) },
        ];
  return grupos.filter((g) => g.itens.length);
}

/** O título de dentro do quadro vem um nível abaixo do título do mapa. */
type Nivel = "h3" | "h4";

export function ListaDeRelacoes({ Titulo, itens, vista, rede, onAbrir }: { Titulo: Nivel; itens: LigacaoNaVista[]; vista: Vista; rede: Rede; onAbrir: (id: string) => void }) {
  const repetidos = paresRepetidos(itens.map((x) => x.l));
  return (
    <div className="flex flex-col gap-6">
      {gruposDaLista(itens, vista, rede).map((g) => (
        <section key={g.nome} aria-label={g.nome} className="flex flex-col">
          <Titulo className="m-0 mb-1.5 v3-rotulo text-v3-texto-3">{g.nome}</Titulo>
          <ul className="m-0 flex list-none flex-col p-0">
            {g.itens.map((x) => (
              <li key={x.l.id}>
                <ItemDaLista x={x} vista={vista} rede={rede} repetido={repetidos.has(parDe(x.l.de, x.l.para))} onAbrir={() => onAbrir(x.l.id)} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ detalhe

function Voltar({ onVoltar, focar }: { onVoltar: () => void; focar: boolean }) {
  const botao = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (focar) botao.current?.focus({ preventScroll: false });
  }, [focar]);
  return (
    <button ref={botao} type="button" onClick={onVoltar} className="hz-alvo -ml-1 inline-flex w-fit items-center gap-1.5 v3-link v3-legenda">
      <ArrowLeft size={15} aria-hidden="true" />
      Todas as relações
    </button>
  );
}

function Fontes({ fontes }: { fontes: FonteDaRelacao[] }) {
  return (
    <ul aria-label="Fontes" className="m-0 flex list-none flex-col gap-3 p-0">
      {fontes.map((f, i) => (
        <li key={`${f.veiculo}-${i}`} className="mapa-rel-citacao flex flex-col gap-1">
          {f.citacao ? <q className="v3-legenda text-v3-texto">{f.citacao}</q> : <span className="v3-legenda text-v3-texto">{f.titulo}</span>}
          <span className="v3-legenda text-v3-texto-3">
            <LinkDaFonte fonte={f} trecho={f.citacao} className="v3-link" semLink="">
              {f.veiculo || f.titulo}
            </LinkDaFonte>
            {f.data && (
              <>
                , <span className="v3-dados">{dataCurta(f.data)}</span>
              </>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Bloco({ titulo, children }: { titulo: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 border-t border-v3-linha pt-4">
      <p className="m-0 flex flex-wrap items-center gap-2 v3-rotulo text-v3-texto-3">{titulo}</p>
      {children}
    </div>
  );
}

/** Hoje, A, B e C da MESMA relação, lado a lado: a resposta curta para "e nos outros futuros?". */
function NosQuatroMomentos({ x, vista, onVista }: { x: LigacaoNaVista; vista: Vista; onVista: (v: Vista) => void }) {
  return (
    <div role="group" aria-label="Esta relação hoje e em cada cenário" className="mapa-rel-momentos">
      {VISTAS.map((v) => {
        const e = x.l.estados[v];
        const texto = !e ? "não existe" : e.mudanca === "mantida" ? "segue igual" : rotuloDaLigacao(e);
        return (
          <button key={v} type="button" className="mapa-rel-momento" data-vista={v} aria-pressed={vista === v} disabled={!e} onClick={() => onVista(v)}>
            <span className="v3-dados font-semibold">{v === "presente" ? "Hoje" : v}</span>
            <span className="mapa-rel-momento-texto">{texto}</span>
          </button>
        );
      })}
    </div>
  );
}

export function DetalheDaLigacao({ Titulo, x, vista, rede, onVista, onVoltar, focar }: { Titulo: Nivel; x: LigacaoNaVista; vista: Vista; rede: Rede; onVista: (v: Vista) => void; onVoltar: () => void; focar: boolean }) {
  const hoje = x.l.estados.presente;
  const { e } = x;
  const noCenario = vista !== "presente";
  const fontes = noCenario ? [...e.fontes, ...(hoje?.fontes ?? []).filter((f) => !e.fontes.some((g) => g.documento === f.documento && g.url === f.url && g.citacao === f.citacao))] : e.fontes;
  return (
    <div className="flex flex-col gap-4">
      <Voltar onVoltar={onVoltar} focar={focar} />
      <div className="flex items-start gap-3">
        <DiscoDaLigacao e={e} vista={vista} tamanho={36} />
        <div className="flex min-w-0 flex-col gap-1">
          <Titulo className="m-0 v3-subtitulo text-v3-texto">{nomeDoPar(rede, x.l, e)}</Titulo>
          <p className="m-0 v3-legenda text-v3-texto-2">
            {NOME_DO_TIPO[e.tipo]}: {SENTIDO_DO_TIPO[e.tipo]}
            {e.intensidade && (
              <>
                {" "}
                · intensidade <strong className="font-medium text-v3-texto">{e.intensidade}</strong>
              </>
            )}
            {!noCenario && (
              <>
                {" "}
                · confiança <strong className="font-medium text-v3-texto">{e.confianca}</strong>
              </>
            )}
          </p>
        </div>
      </div>
      {x.l.origem === "analise" && <NosQuatroMomentos x={x} vista={vista} onVista={onVista} />}

      {noCenario && (
        <Bloco
          titulo={
            <>
              {NOME_DA_VISTA[vista]} <SeloDaMudanca e={e} vista={vista} />
            </>
          }
        >
          <p className="m-0 v3-corpo text-v3-texto">{e.texto}</p>
        </Bloco>
      )}
      {hoje ? (
        <Bloco
          titulo={
            <>
              Hoje <ChipEpistemico tipo={hoje.marca} compacto />
            </>
          }
        >
          {hoje.texto && <p className="m-0 v3-corpo text-v3-texto">{hoje.texto}</p>}
        </Bloco>
      ) : (
        <Bloco titulo="Hoje">
          <p className="m-0 v3-corpo text-v3-texto-2">A análise não registra esta relação hoje. Ela só aparece nos cenários.</p>
        </Bloco>
      )}
      {x.l.mecanismo && (
        <Bloco titulo="O que move esta relação">
          <p className="m-0 v3-corpo text-v3-texto-2">{x.l.mecanismo}</p>
        </Bloco>
      )}
      {x.l.incerteza && (
        <Bloco titulo="O que não se sabe">
          <p className="m-0 v3-corpo text-v3-texto-2">{x.l.incerteza}</p>
        </Bloco>
      )}
      <Bloco titulo={fontes.length === 1 ? "Fonte" : "Fontes"}>
        {fontes.length ? (
          <Fontes fontes={fontes} />
        ) : (
          <p className="m-0 v3-legenda text-v3-texto-3">
            {!noCenario && e.afirmacoes > 0
              ? `${e.afirmacoes === 1 ? "1 afirmação registrada" : `${e.afirmacoes} afirmações registradas`} na base, ainda sem o trecho.`
              : noCenario
                ? "Projeção da análise, sem fonte direta."
                : "Sem fonte registrada: é leitura da análise."}
          </p>
        )}
      </Bloco>
    </div>
  );
}

export function DetalheDoNo({ Titulo, no, itens, vista, rede, r, onAbrir, onVoltar, focar }: { Titulo: Nivel; no: No; itens: LigacaoNaVista[]; vista: Vista; rede: Rede; r: ResultadoDeInvestigacao; onAbrir: (id: string) => void; onVoltar: () => void; focar: boolean }) {
  const ator = r.atores.find((a) => (no.especie === "pais" ? a.tipo === "estado" && a.iso === no.id : a.id === no.id));
  const minhas = itens.filter((x) => x.l.de === no.id || x.l.para === no.id);
  const internos = no.especie === "pais" ? rede.nos.filter((n) => n.especie === "interno" && n.pais === no.id) : [];
  const dosInternos = itens.filter((x) => internos.some((n) => x.l.de === n.id || x.l.para === n.id) && !minhas.includes(x));
  const membros = (no.membros?.[vista] ?? []).filter((iso) => rede.paisesCitados.includes(iso)).map((iso) => infoDoPais(iso)?.curto ?? iso);
  const onde = no.especie === "interno" ? `Dentro de: ${infoDoPais(no.pais!)?.nome}` : no.especie === "organizacao" ? "Organização" : no.especie === "solto" ? "Sem lugar próprio no mapa" : "País";
  const implicacao = vista !== "presente" && ator ? implicacaoDoAtor(ator, vista) : undefined;
  const repetidos = paresRepetidos(minhas.map((x) => x.l));
  return (
    <div className="flex flex-col gap-4">
      <Voltar onVoltar={onVoltar} focar={focar} />
      <div className="flex flex-col gap-1">
        <Titulo className="m-0 v3-subtitulo text-v3-texto">{no.nome}</Titulo>
        <p className="m-0 v3-legenda text-v3-texto-3">
          {onde} · {minhas.length === 1 ? "1 relação" : `${minhas.length} relações`} {vista === "presente" ? "hoje" : `no cenário ${vista}`}
        </p>
      </div>
      {(no.papel || ator?.papel) && <p className="m-0 v3-corpo text-v3-texto-2">{ator?.papel ?? no.papel}</p>}
      {implicacao && (
        <Bloco titulo={NOME_DA_VISTA[vista]}>
          <p className="m-0 v3-corpo text-v3-texto">{implicacao}</p>
        </Bloco>
      )}
      {membros.length > 0 && (
        <Bloco titulo="Membros citados na análise">
          <p className="m-0 v3-corpo text-v3-texto">{membros.join(", ")}</p>
        </Bloco>
      )}
      {minhas.length > 0 ? (
        <Bloco titulo="Relações">
          <ul className="m-0 flex list-none flex-col p-0">
            {minhas.map((x) => (
              <li key={x.l.id}>
                <ItemDaLista x={x} vista={vista} rede={rede} repetido={repetidos.has(parDe(x.l.de, x.l.para))} onAbrir={() => onAbrir(x.l.id)} />
              </li>
            ))}
          </ul>
        </Bloco>
      ) : (
        <p className="m-0 v3-legenda text-v3-texto-2">Nenhuma relação com os filtros atuais.</p>
      )}
      {dosInternos.length > 0 && (
        <Bloco titulo="Dos atores de dentro do país">
          <ul className="m-0 flex list-none flex-col p-0">
            {dosInternos.map((x) => (
              <li key={x.l.id}>
                <ItemDaLista x={x} vista={vista} rede={rede} onAbrir={() => onAbrir(x.l.id)} />
              </li>
            ))}
          </ul>
        </Bloco>
      )}
    </div>
  );
}

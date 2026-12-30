/**
 * Dois jeitos de ver a rede inteira de uma vez: os quatro momentos lado a lado (Hoje, A, B e C no mesmo quadro) e a
 * tabela, que é a alternativa em texto do mapa e a que se leva para um trabalho.
 */
import { useMemo } from "react";
import type { ResultadoDeInvestigacao } from "../../../types/investigacao";
import type { Vista } from "../../../types/cenario";
import { NOME_DO_TIPO, parDe } from "./dados";
import { enquadrar } from "./geometria";
import { DiscoDaLigacao, GlifoDaMudanca } from "./Glifos";
import { Mapa } from "./Mapa";
import { ligacoesDaVista, ordenar, paresRepetidos, resumoDaVista, rotuloDaLigacao, VISTAS, type LigacaoNaVista, type Rede } from "./rede";
import { useMedida } from "./useMedida";

const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function MapaPequeno({ rede, itens, vista }: { rede: Rede; itens: LigacaoNaVista[]; vista: Vista }) {
  const { ref, tela } = useMedida<HTMLDivElement>();
  // todos os países no quadro, para os quatro mostrarem a mesma coisa; só no celular fica a região do foco
  const cam = useMemo(() => enquadrar(rede.nos, tela, rede.foco, { folga: { x: 30, y: 22 }, todos: tela.w >= 400 }), [rede, tela]);
  return (
    <div ref={ref} className="mapa-rel-mini-caixa" aria-hidden="true">
      <Mapa rede={rede} itens={itens} vista={vista} tela={tela} cam={cam} estatico comTexto={false} />
    </div>
  );
}

export function Comparacao({ rede, r, onAbrir }: { rede: Rede; r: ResultadoDeInvestigacao; onAbrir: (v: Vista) => void }) {
  return (
    <ul className="mapa-rel-comparar" aria-label="Hoje e os três cenários, lado a lado">
      {VISTAS.map((v) => {
        const c = v === "presente" ? null : r.cenarios.find((x) => x.id === v);
        if (v !== "presente" && !c) return null;
        const itens = ligacoesDaVista(rede, v);
        return (
          <li key={v}>
            <button type="button" className="mapa-rel-mini" data-vista={v} onClick={() => onAbrir(v)}>
              <MapaPequeno rede={rede} itens={itens} vista={v} />
              <span className="flex flex-col gap-1 p-4">
                <span className="flex items-baseline gap-2">
                  <span className="mapa-rel-mini-letra v3-dados font-semibold">{c ? v : "Hoje"}</span>
                  <span className="v3-corpo font-medium text-v3-texto">{c ? c.nome : "O que as fontes registram"}</span>
                </span>
                <span className="v3-legenda text-v3-texto-2">{maiuscula(resumoDaVista(itens, v, true))}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function TabelaDeRelacoes({ rede, r, onAbrir }: { rede: Rede; r: ResultadoDeInvestigacao; onAbrir: (id: string, v: Vista) => void }) {
  const linhas = ordenar(
    rede.ligacoes.flatMap((l) => {
      const e = l.estados.presente ?? l.estados.A ?? l.estados.B ?? l.estados.C;
      return e ? [{ l, e, muda: false }] : [];
    }),
    rede.foco,
  );
  const nome = (id: string) => rede.nos.find((n) => n.id === id)?.curto ?? id;
  const repetidos = paresRepetidos(rede.ligacoes);
  return (
    <div className="mapa-rel-tabela-caixa" role="region" aria-label="Tabela de relações" tabIndex={0}>
      <table className="mapa-rel-tabela">
        <caption className="sr-only">Cada relação hoje e em cada cenário</caption>
        <thead>
          <tr>
            <th scope="col">Relação</th>
            {VISTAS.map((v) => {
              const c = v === "presente" ? null : r.cenarios.find((x) => x.id === v);
              return (
                <th key={v} scope="col" data-vista={v}>
                  <span className="v3-dados font-semibold">{c ? v : "Hoje"}</span>
                  {c && <span className="block font-normal text-v3-texto-3">{c.nome}</span>}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {linhas.map(({ l, e: ref }) => (
            <tr key={l.id}>
              <th scope="row">
                {nome(l.de)} e {nome(l.para)}
                {/* o mesmo par com duas relações: o tipo separa uma da outra */}
                {repetidos.has(parDe(l.de, l.para)) && <span className="block font-normal text-v3-texto-3">{NOME_DO_TIPO[ref.tipo].toLowerCase()}</span>}
              </th>
              {VISTAS.map((v) => {
                const e = l.estados[v];
                if (!e) return <td key={v} className="text-v3-texto-3">{v === "presente" ? "Não registrada" : l.origem === "base" ? "A análise não trata" : "Não existe"}</td>;
                const muda = !!e.mudanca && e.mudanca !== "mantida";
                return (
                  <td key={v} data-vista={v} data-muda={muda || undefined}>
                    <button type="button" className="mapa-rel-celula" onClick={() => onAbrir(l.id, v)} title={e.texto || undefined}>
                      {e.mudanca ? <GlifoDaMudanca mudanca={e.mudanca} tamanho={14} /> : <DiscoDaLigacao e={e} vista={v} tamanho={22} />}
                      <span>{!e.mudanca ? NOME_DO_TIPO[e.tipo] : muda ? rotuloDaLigacao(e) : "segue igual"}</span>
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

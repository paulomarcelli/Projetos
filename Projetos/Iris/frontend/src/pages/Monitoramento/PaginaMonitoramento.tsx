/**
 * Monitoramento (refeito em 26/12/2026, design-system-v3 §35): a agenda de sinais de uma análise. Uma coisa por tela: o
 * que observar no mundo, até quando e onde, e que futuro cada sinal reforça. A análise se escolhe no alto, como no Mapa
 * de relações e na Linha do tempo, e sai daqui quando a conversa é excluída.
 *
 * Nada é simulado: a Iris ainda não busca acontecimentos sobre os sinais. A página diz isso numa frase, e quem confere a
 * fonte marca o que viu (fica neste navegador). Não há placar por cenário: somar sinais pareceria confirmar um futuro.
 */
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { AgendaDeSinais } from "../../components/analysis/v3/Sinais";
import { CabecalhoComAnalise } from "../../components/research/historico/CabecalhoComAnalise";
import { useResultados } from "../../components/research/historico/hooks/useResultados";
import { EstadoV3, LetraCenario } from "../../components/v3/primitivos";
import { ROTAS } from "../../config/rotas";
import type { ResultadoDeInvestigacao } from "../../types/investigacao";

/** As letras da agenda, com o nome de cada futuro. */
function NomesDosFuturos({ r }: { r: ResultadoDeInvestigacao }) {
  return (
    <ul aria-label="Os futuros da análise" className="m-0 flex list-none flex-wrap gap-x-7 gap-y-1 p-0">
      {r.cenarios.map((c) => (
        <li key={c.id}>
          <Link to={ROTAS.cenarioDaInvestigacao(r.id, c.id)} aria-label={`Abrir o cenário ${c.id}: ${c.nome}`} className="group inline-flex min-h-11 items-center gap-2 v3-corpo text-v3-texto md:min-h-8">
            <LetraCenario id={c.id} tamanho={24} />
            <span className="group-hover:underline">{c.nome}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function PaginaMonitoramento() {
  const { resultados, carregando, escolher } = useResultados();
  const [params] = useSearchParams();
  const [escolhida, setEscolhida] = useState(params.get("analise") ?? "");
  const temSinais = (x: ResultadoDeInvestigacao) => x.sinais.length > 0;
  const comSinais = resultados.filter(temSinais);
  const r = escolher(escolhida, temSinais);
  return (
    <>
      <CabecalhoComAnalise titulo="Monitoramento" resultados={comSinais} escolhida={r} aoEscolher={setEscolhida} />
      {carregando && !r ? (
        <EstadoV3 tipo="carregando" titulo="Lendo os sinais das análises" moldura={false} />
      ) : !r ? (
        <EstadoV3
          titulo="Os sinais vêm das suas análises"
          acao={
            <Link to={ROTAS.novaComParametros} className="v3-botao v3-botao-secundario v3-botao-pequeno">
              Começar uma investigação
            </Link>
          }
        >
          Cada análise diz o que observar no mundo e que futuro cada sinal reforça. Quando houver uma pronta no seu histórico, os sinais dela aparecem aqui, em
          ordem de prazo.
        </EstadoV3>
      ) : (
        <div className="flex max-w-[56rem] flex-col gap-8">
          <div className="flex flex-col gap-4">
            <p className="m-0 max-w-[65ch] v3-corpo text-v3-texto-2">
              O que observar para saber qual futuro ganha força.{" "}
              <span className="print:hidden">A Iris ainda não confere os sinais sozinha: olhe a fonte e marque o que viu.</span>
            </p>
            <NomesDosFuturos r={r} />
          </div>
          <AgendaDeSinais key={r.id} r={r} />
          <p className="m-0 v3-legenda text-v3-texto-3 print:hidden">O que você marca fica salvo neste navegador e aparece também na análise.</p>
        </div>
      )}
    </>
  );
}

export default PaginaMonitoramento;

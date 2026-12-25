/**
 * O mapa de relações da landing (v6, design-system-v3 §28): o MESMO desenho da página e da análise (motor/Mapa), com
 * a mesma base, as mesmas curvas e os mesmos símbolos.
 *
 * Por que não o componente inteiro: ele pede a análise (ProvedorDoResultado) e busca GET /graph/countries. No build
 * normal a API não está hospedada (o cartão mostraria erro), e o exemplo da prévia é um caso real com nomes de
 * pessoas, que a landing não mostra (paginas.test.tsx). Aqui entram relações de EXEMPLO ligadas à pergunta da
 * demonstração, sem texto de afirmação: só países e linhas. Decorativo (aria-hidden); o texto do cartão diz o que é.
 *
 * Movimento: as linhas se desenham uma a uma, uma vez, ao entrar na tela. Com "reduzir movimento", já nascem prontas.
 */
import "../relations/motor/mapa-relacoes.css";
import { useInView, useReducedMotion } from "motion/react";
import { useMemo, useRef } from "react";
import type { Ordinal } from "../../types/grafo";
import type { TipoRelacao } from "../../types/relacao";
import { infoDoPais } from "../relations/motor/dados";
import { enquadrar } from "../relations/motor/geometria";
import { Mapa } from "../relations/motor/Mapa";
import { ligacoesDaVista, type EstadoDaLigacao, type No, type Rede } from "../relations/motor/rede";
import { useMedida } from "../relations/motor/useMedida";

const pais = (iso: string): No => {
  const p = infoDoPais(iso)!;
  return { id: p.iso3, especie: "pais", nome: p.nome, curto: p.curto, lugar: [p.lon, p.lat], isoNum: p.isoNum };
};
const hoje = (tipo: TipoRelacao, intensidade: Ordinal): EstadoDaLigacao => ({ existe: true, tipo, direcao: "bidirecional", intensidade, confianca: "moderada", texto: "", marca: "hipotese", fontes: [], afirmacoes: 0 });

/** Relações de exemplo (ilustração): a disputa entre EUA e China e o comércio do Brasil. */
const EXEMPLO: [string, string, TipoRelacao, Ordinal][] = [
  ["USA", "CHN", "competicao", "alta"],
  ["BRA", "CHN", "fluxo", "alta"],
  ["BRA", "USA", "fluxo", "moderada"],
  ["BRA", "ARG", "cooperacao", "moderada"],
];

export function MapaVitrine() {
  const reduzir = useReducedMotion();
  const quadro = useRef<HTMLDivElement>(null);
  const visivel = useInView(quadro, { once: true, amount: 0.4 });
  const { ref, tela } = useMedida<HTMLDivElement>();
  const rede = useMemo<Rede>(() => {
    const isos = [...new Set(EXEMPLO.flatMap(([a, b]) => [a, b]))];
    return {
      nos: isos.map(pais),
      ligacoes: EXEMPLO.map(([de, para, tipo, i]) => ({ id: `${de}-${para}`, de, para, origem: "analise" as const, estados: { presente: hoje(tipo, i), A: null, B: null, C: null } })),
      foco: "BRA",
      paisesCitados: isos,
    };
  }, []);
  const itens = useMemo(() => ligacoesDaVista(rede, "presente"), [rede]);
  const cam = useMemo(() => enquadrar(rede.nos, tela, rede.foco), [rede, tela]);
  return (
    <div ref={quadro} className="mapa-rel absolute inset-0" data-visivel={visivel || undefined}>
      <div ref={ref} className="absolute inset-0" style={{ background: "var(--mapa-mar)" }}>
        <Mapa rede={rede} itens={itens} vista="presente" tela={tela} cam={cam} estatico desenhar={!reduzir} />
      </div>
    </div>
  );
}

export default MapaVitrine;

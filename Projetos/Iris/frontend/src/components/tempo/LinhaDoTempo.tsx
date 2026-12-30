/**
 * Linha do tempo de uma análise (design-system-v3 §33, refeita em 25/12/2026): o que já aconteceu chega até hoje, e de
 * hoje saem os três futuros, ano a ano. O mesmo desenho serve à página Linha do tempo e à página de cada cenário.
 *
 * Uma leitura por vez: os fatos são discretos, Hoje é o ponto fixo, os futuros têm a cor. O que vale para os três (o
 * calendário) fica junto do ano e é escrito uma vez. O tipo de cada afirmação e a fonte abrem no toque.
 *
 * Três arranjos, pela largura da caixa: o tempo anda para a direita (largo), desce com os futuros lado a lado (médio) ou
 * desce com um futuro por vez (celular).
 */
import "./tempo.css";
import { Fragment, useState } from "react";
import { Link } from "react-router";
import { ROTAS } from "../../config/rotas";
import type { Cenario, CenarioId } from "../../types/cenario";
import { useResultado } from "../analysis/investigacao/contexto";
import { LARGURA_DO_PAPEL, useImprimindo } from "../../hooks/useImprimindo";
import { useMedida } from "../relations/motor/useMedida";
import { Segmentado } from "../ui/segmentado";
import { Galho, MarcoDoTempo } from "./Marco";
import { Ramos, type Arranjo } from "./Ramos";
import { dataDeHoje, montarTempo, type Coluna, type Marco, type Tempo } from "./tempo";

/** Larguras mínimas (px): a coluna dos fatos, a de Hoje, um ano na horizontal e um futuro na vertical. */
const LARGURA = { fatos: 240, hoje: 160, soHoje: 136, ano: 158, futuro: 200, margem: 56 };

export function arranjoPara(largura: number, t: Tempo, comFatos: boolean): Arranjo {
  if (!largura) return "desce"; // sem medida (testes): tudo escrito
  const deitado = (comFatos ? LARGURA.fatos + LARGURA.hoje : LARGURA.soHoje) + t.colunas.length * LARGURA.ano;
  if (largura >= deitado && largura >= 620) return "anda";
  return t.cenarios.length > 1 && largura >= LARGURA.margem + t.cenarios.length * LARGURA.futuro ? "desce" : "um";
}

/** Fatos à vista antes de "ver os anteriores": os mais recentes bastam para entender de onde se parte. */
const FATOS_A_VISTA = 5;

/** `so`: a linha de um futuro só, sem os fatos (a página daquele cenário já diz qual é). */
export function LinhaDoTempo({ so, nivel = 2, agora }: { so?: CenarioId; nivel?: 2 | 3; agora?: Date }) {
  const { r } = useResultado();
  const [hoje] = useState(() => agora ?? new Date());
  const inteiro = montarTempo(r, hoje);
  const t: Tempo = so ? recortar(inteiro, so) : inteiro;
  const [escolhido, setEscolhido] = useState<CenarioId | undefined>(t.cenarios[0]?.id);
  const [todos, setTodos] = useState(false);
  const { ref: medida, tela } = useMedida<HTMLElement>();
  const [quadro, setQuadro] = useState<HTMLDivElement | null>(null);
  const imprimindo = useImprimindo();
  const arranjo = arranjoPara(imprimindo ? LARGURA_DO_PAPEL : tela.w, t, t.passado.length > 0);
  const futuro = t.cenarios.find((c) => c.id === escolhido) ?? t.cenarios[0];
  const vistos = arranjo === "um" && futuro ? [futuro] : t.cenarios;
  const Titulo = `h${nivel}` as "h2" | "h3";

  const fatos = t.passado.filter((m) => m.especie === "fato").length;
  const escondidos = todos || imprimindo || fatos <= FATOS_A_VISTA + 1 ? 0 : fatos - FATOS_A_VISTA;
  const passado = t.passado.slice(escondidos);

  if (!t.colunas.length && !t.passado.length) return <p className="m-0 v3-legenda text-v3-texto-2">A análise não registrou acontecimentos com data.</p>;
  return (
    <section ref={medida} className="tempo" aria-label={so ? `Linha do tempo do cenário ${so}` : "Linha do tempo da análise"} data-arranjo={arranjo} data-so={so}>
      <div ref={setQuadro} className="tempo-quadro" data-fatos={passado.length > 0 || undefined}>
        <Ramos quadro={quadro} arranjo={arranjo} chave={`${r.id}|${vistos.map((c) => c.id)}|${passado.length}`} />
        {passado.length > 0 && (
          <div className="tempo-passado">
            <Titulo className="sr-only">O que já aconteceu</Titulo>
            {escondidos > 0 && (
              <button type="button" className="tempo-anteriores hz-alvo v3-link v3-legenda" onClick={() => setTodos(true)}>
                Ver {escondidos === 1 ? "o fato anterior" : `os ${escondidos} fatos anteriores`}
              </button>
            )}
            <ol className="tempo-fatos">
              {passado.map((m, i) => (
                <MarcoDoTempo key={m.id} m={m} ancora={`fato:${m.id}`} ano={m.ano === passado[i - 1]?.ano ? "ouvinte" : "sempre"} />
              ))}
            </ol>
          </div>
        )}
        {t.colunas.length > 0 && (
          <>
            <div className="tempo-hoje">
              <Partida t={t} hoje={hoje} />
            </div>
            <div className="tempo-futuros">
              {arranjo === "um" && t.cenarios.length > 1 && futuro && (
                <Segmentado
                  rotulo="Futuro"
                  valor={futuro.id}
                  onMudar={setEscolhido}
                  classe="tempo-escolha"
                  opcoes={t.cenarios.map((c) => ({
                    id: c.id,
                    rotulo: `Cenário ${c.id}: ${c.nome}`,
                    conteudo: (
                      <>
                        <span className="tempo-escolha-letra">{c.id}</span>
                        {c.arquetipo}
                      </>
                    ),
                  }))}
                />
              )}
              <Grade t={t} vistos={vistos} arranjo={arranjo} Titulo={Titulo} nomes={!so} hoje={hoje.getFullYear()} />
            </div>
          </>
        )}
      </div>
      {t.colunas.length > 0 && !so && (
        <p className="tempo-legenda">
          {passado.length > 0 && (
            <span>
              <i aria-hidden="true" data-cheia /> Aconteceu
            </span>
          )}
          <span>
            <i aria-hidden="true" /> Hipótese da análise, não previsão
          </span>
        </p>
      )}
    </section>
  );
}

/** Só os fatos, em ordem, no mesmo desenho (os Fundamentos da análise). */
export function FatosNoTempo({ marcos }: { marcos: Marco[] }) {
  return (
    <div className="tempo" data-arranjo="fatos">
      <ol className="tempo-fatos">
        {marcos.map((m, i) => (
          <MarcoDoTempo key={m.id} m={m} ano={m.ano === marcos[i - 1]?.ano ? "ouvinte" : "sempre"} />
        ))}
      </ol>
    </div>
  );
}

/** De onde os futuros saem: hoje. Numa análise antiga, que já entrou nos anos projetados, é o início dela. */
function Partida({ t, hoje }: { t: Tempo; hoje: Date }) {
  const antes = t.hoje.onde === "antes";
  return (
    <>
      <p className="tempo-hoje-rotulo">
        <span className="tempo-hoje-nome">{antes ? "Hoje" : "Início"}</span> <span className="tempo-hoje-data">{antes ? dataDeHoje(hoje) : t.inicio}</span>
      </p>
      <span aria-hidden="true" className="tempo-hoje-ponto" data-ancora="hoje" />
    </>
  );
}

const recortar = (t: Tempo, id: CenarioId): Tempo => ({ ...t, passado: [], cenarios: t.cenarios.filter((c) => c.id === id), colunas: t.colunas.filter((c) => c.cenarios[id].length || c.calendario.length) });

function Futuro({ c, Titulo }: { c: Cenario; Titulo: "h2" | "h3" }) {
  const { r } = useResultado();
  return (
    <Titulo className="tempo-nome" data-cenario={c.id}>
      <Link to={ROTAS.cenarioDaInvestigacao(r.id, c.id)} className="hz-alvo inline-block">
        <span className="tempo-letra">{c.id}</span> {c.nome}
      </Link>
    </Titulo>
  );
}

function Ano({ c, hoje }: { c: Coluna; hoje: number }) {
  return (
    <>
      <p className="tempo-ano">
        {c.ano}
        {c.ano === hoje && <span className="tempo-ano-hoje"> hoje</span>}
      </p>
      <Galho marcos={c.calendario} rotulo={`${c.ano}, datas que valem para todos os futuros`} className="tempo-calendario" />
    </>
  );
}

/** Os anos e os futuros. Deitada: um ano por coluna. Em pé: um ano por faixa, os futuros em colunas. */
function Grade({ t, vistos, arranjo, Titulo, nomes, hoje }: { t: Tempo; vistos: Cenario[]; arranjo: Arranjo; Titulo: "h2" | "h3"; nomes: boolean; hoje: number }) {
  const doAno = (col: Coluna, c: Cenario): Marco[] => col.cenarios[c.id];
  if (arranjo === "anda") {
    // por futuro: o nome (se houver), o fio e os acontecimentos de cada ano
    const passo = nomes ? 3 : 2;
    return (
      <div className="tempo-grade" style={{ gridTemplateColumns: `repeat(${t.colunas.length}, minmax(0, 1fr))` }}>
        {t.colunas.map((col, k) => (
          <div key={col.ano} className="tempo-cabeca" style={{ gridColumn: k + 1, gridRow: 1 }}>
            <Ano c={col} hoje={hoje} />
          </div>
        ))}
        {vistos.map((c, i) => (
          <Fragment key={c.id}>
            {nomes && (
              <div className="tempo-titulo" style={{ gridColumn: "1 / -1", gridRow: 2 + passo * i }}>
                <Futuro c={c} Titulo={Titulo} />
              </div>
            )}
            <span aria-hidden="true" className="tempo-trilho" data-cenario={c.id} data-ancora={`ramo:${c.id}`} style={{ gridColumn: "1 / -1", gridRow: passo + passo * i }} />
            {t.colunas.map((col, k) => (
              <div key={col.ano} className="tempo-celula" style={{ gridColumn: k + 1, gridRow: passo + 1 + passo * i }}>
                <Galho marcos={doAno(col, c)} cenario={c.id} rotulo={`Cenário ${c.id}, ${col.ano}`} />
              </div>
            ))}
          </Fragment>
        ))}
      </div>
    );
  }
  const linhas = 1 + t.colunas.length * 2;
  return (
    <div className="tempo-grade" style={{ gridTemplateColumns: `repeat(${vistos.length}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${linhas}, auto)` }}>
      {vistos.map((c, i) => (
        <Fragment key={c.id}>
          <span aria-hidden="true" className="tempo-trilho" data-cenario={c.id} data-ancora={`ramo:${c.id}`} style={{ gridColumn: i + 1, gridRow: "1 / -1" }} />
          {nomes && (
            <div className="tempo-titulo" style={{ gridColumn: i + 1, gridRow: 1 }}>
              <Futuro c={c} Titulo={Titulo} />
            </div>
          )}
        </Fragment>
      ))}
      {t.colunas.map((col, k) => (
        <Fragment key={col.ano}>
          <div className="tempo-cabeca" style={{ gridColumn: "1 / -1", gridRow: 2 + 2 * k }}>
            <Ano c={col} hoje={hoje} />
          </div>
          {vistos.map((c, i) => (
            <div key={c.id} className="tempo-celula" style={{ gridColumn: i + 1, gridRow: 3 + 2 * k }}>
              <Galho marcos={doAno(col, c)} cenario={c.id} rotulo={`Cenário ${c.id}, ${col.ano}`} />
            </div>
          ))}
        </Fragment>
      ))}
    </div>
  );
}

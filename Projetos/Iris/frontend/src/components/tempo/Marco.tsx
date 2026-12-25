/**
 * Um acontecimento na linha do tempo: a marca, a data e o texto. Tocar abre o detalhe ao lado: que tipo de afirmação é
 * aquela, de onde ela vem e o que conferir. O que se repetiria em toda linha (fato, hipótese, "ver fonte") mora aqui.
 */
import { Popover } from "radix-ui";
import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { ROTAS } from "../../config/rotas";
import type { CenarioId } from "../../types/cenario";
import { useResultado } from "../analysis/investigacao/contexto";
import { ListaDeEvidencias } from "../analysis/v3/pecas";
import type { Especie, Marco } from "./tempo";

const NOME_DA_ESPECIE: Record<Especie, string> = {
  fato: "Fato",
  premissa: "Premissa da análise",
  calendario: "Data do calendário",
  projecao: "Projeção",
  condicional: "Projeção com condição",
};

/** Sem fonte direta, a tela diz o que a afirmação é, em vez de calar. */
const SEM_FONTE: Record<Especie, string> = {
  fato: "A análise não guardou a fonte deste acontecimento.",
  premissa: "É o que a análise supõe para começar.",
  calendario: "Vale para todos os futuros desta análise.",
  projecao: "Hipótese da análise, sem fonte direta. Não é previsão.",
  condicional: "Hipótese da análise: só vale se a condição acontecer.",
};

function Detalhe({ m, cenario }: { m: Marco; cenario?: CenarioId }) {
  const { r, ix } = useResultado();
  const temFonte = m.evento.evidencias?.some((e) => ix.evidencias.has(e));
  const sinais = (m.evento.sinais ?? []).flatMap((s) => ix.sinais.get(s) ?? []);
  return (
    <>
      <div className="flex flex-col gap-1">
        <p className="tempo-det-tipo" data-cenario={cenario}>
          {NOME_DA_ESPECIE[m.especie]}
          {cenario && ` no cenário ${cenario}`} · {m.data}
        </p>
        <p className="m-0 v3-corpo font-semibold text-v3-texto">{m.texto}</p>
      </div>
      {m.virada && <p className="m-0 v3-legenda text-v3-texto-2">Ponto de virada: muda o rumo do que vem depois.</p>}
      {m.condicao && <p className="m-0 v3-legenda text-v3-texto-2">{m.especie === "calendario" || m.especie === "premissa" ? m.condicao : `Condição: ${m.condicao}`}</p>}
      {temFonte ? <ListaDeEvidencias evidencias={m.evento.evidencias} /> : <p className="m-0 v3-legenda text-v3-texto-2">{SEM_FONTE[m.especie]}</p>}
      {sinais.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="m-0 v3-legenda font-semibold text-v3-texto">O que conferir</p>
          {sinais.map((s) => (
            <p key={s.id} className="m-0 v3-legenda text-v3-texto-2">
              <span className="text-v3-texto">{s.sinal}</span>
              {(s.quando || s.ondeAcompanhar) && <span className="block">{[s.quando, s.ondeAcompanhar].filter(Boolean).join(" · ")}</span>}
            </p>
          ))}
        </div>
      )}
      {cenario && (
        <Link to={ROTAS.cenarioDaInvestigacao(r.id, cenario)} className="hz-alvo w-fit v3-link v3-legenda">
          Abrir o cenário {cenario}
        </Link>
      )}
    </>
  );
}

/**
 * `ancora`: nome do ponto que o desenho dos ramos procura (os fatos que convergem em Hoje).
 * `ano`: "sempre" escreve a data inteira; "ouvinte" deixa o ano só para o leitor de tela (já está escrito acima).
 */
export function MarcoDoTempo({ m, cenario, ancora, ano = "ouvinte" }: { m: Marco; cenario?: CenarioId; ancora?: string; ano?: "sempre" | "ouvinte" }) {
  // o portal entra na moldura .iris-v3, onde os tokens valem
  const [moldura, setMoldura] = useState<HTMLElement | null>(null);
  const premissa = m.especie === "premissa";
  const virada = m.virada && !premissa;
  const curta = premissa ? "Premissa" : ano === "sempre" ? m.data : m.noAno;
  return (
    <li className="tempo-marco" data-especie={m.especie} data-virada={virada || undefined} data-ancora={ancora}>
      <span aria-hidden="true" className="tempo-marca" />
      <Popover.Root onOpenChange={(v) => v && setMoldura(document.querySelector<HTMLElement>(".iris-v3"))}>
        <Popover.Trigger className="tempo-corpo">
          {(curta || virada) && (
            <span className="tempo-data">
              {curta}
              {ano === "ouvinte" && !premissa && <span className="sr-only"> {m.ano}</span>}
              {curta && virada && " · "}
              {virada && <span className="tempo-virada">ponto de virada</span>}
            </span>
          )}
          <span className="tempo-texto">{m.texto}</span>
        </Popover.Trigger>
        <Popover.Portal container={moldura}>
          <Popover.Content className="tempo-detalhe" side="bottom" align="start" sideOffset={6} collisionPadding={16} aria-label={m.texto}>
            <Detalhe m={m} cenario={cenario} />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </li>
  );
}

/** Os acontecimentos de um ano, no mesmo galho. */
export function Galho({ marcos, cenario, rotulo, className = "", children }: { marcos: Marco[]; cenario?: CenarioId; rotulo: string; className?: string; children?: ReactNode }) {
  if (!marcos.length && !children) return null;
  return (
    <ol className={`tempo-galho ${className}`} aria-label={rotulo} data-cenario={cenario}>
      {marcos.map((m) => (
        <MarcoDoTempo key={m.id} m={m} cenario={m.especie === "calendario" ? undefined : cenario} />
      ))}
      {children}
    </ol>
  );
}

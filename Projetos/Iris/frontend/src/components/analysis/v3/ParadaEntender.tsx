/**
 * Entender: a primeira seção da leitura contínua. A pergunta está no título da página; a resposta vem logo abaixo, na
 * maior letra do texto, e só depois o que a sustenta. Ordem de quem lê para escrever o policy brief (FutuRI Lab,
 * 04/12/2026): a conclusão, a conjuntura e os atores (o ponto de partida) e o que isso muda no futuro.
 */
import { ChevronRight } from "lucide-react";
import type { Afirmacao } from "../../../types/fonte";
import type { CenarioId } from "../../../types/cenario";
import { rolarAte } from "../../../utils/movimento";
import { fatosDaAnalise } from "../../tempo/tempo";
import { LetraCenario, TituloDeBloco } from "../../v3/primitivos";
import { atoresCentrais } from "../conversa/complementos";
import { useResultado } from "../investigacao/contexto";
import { contextoDoCaso, montarDiagnostico } from "../investigacao/estrutura";
import { LinkCenario } from "./LinkCenario";
import { AfirmacaoComEvidencia, ConfiancaDaAnalise, VerEvidencia } from "./pecas";
import { descobertas } from "./prospectiva";
import "./analise.css";

/** `semConversa`: a conversa não está ao lado (celular, tela cheia); os três futuros entram junto da conclusão. */
export function ParadaEntender({ semConversa = false }: { semConversa?: boolean }) {
  const { r } = useResultado();
  const conclusao = r.conclusaoPrincipal;
  const achados = descobertas({ situacao: [], implicacoes: montarDiagnostico(r).implicacoes });
  const alertas = r.limitacoes.slice(0, 2);
  return (
    <div className="flex flex-col gap-11 sm:gap-12">
      <section aria-labelledby="em-jogo" className="flex flex-col items-start gap-3">
        <h3 id="em-jogo" className="sr-only">
          Conclusão
        </h3>
        <p className="m-0 an-conclusao">{conclusao?.texto ?? r.sintese}</p>
        {conclusao?.evidencias?.length ? <VerEvidencia evidencias={conclusao.evidencias} /> : null}
        <ConfiancaDaAnalise r={r} />
        {semConversa && r.cenarios.length > 0 && (
          <ul aria-label="Os futuros possíveis" className="m-0 mt-2 flex w-full list-none flex-col p-0 print:hidden">
            {r.cenarios.map((c) => (
              <li key={c.id}>
                <LinkCenario c={c} className="-mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center gap-3 rounded-[10px] px-2 text-left hover:bg-v3-recuo" rotulo={`Abrir o cenário ${c.id}: ${c.nome}`}>
                  <LetraCenario id={c.id} tamanho={24} />
                  <span className="min-w-0 flex-1 v3-corpo font-medium text-v3-texto">{c.nome}</span>
                  <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-v3-texto-3" />
                </LinkCenario>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConjunturaEAtores />

      {achados.length > 0 && (
        <section aria-labelledby="achados" className="flex flex-col gap-3">
          <TituloDeBloco id="achados" nivel={3} apoio={achados.every((a) => a.tipo === "inferencia") ? "São inferências da análise." : undefined}>
            O que isso muda no futuro
          </TituloDeBloco>
          <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
            {achados.map((a) => (
              <li key={a.texto}>
                <Achado a={a} mudo={achados.every((x) => x.tipo === "inferencia")} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {alertas.length > 0 && (
        <section aria-labelledby="limites" className="flex max-w-[var(--v4-leitura,68ch)] flex-col gap-1 v3-legenda text-v3-texto-2">
          <h3 id="limites" className="m-0 v3-legenda font-medium text-v3-texto">
            Limites desta análise
          </h3>
          {alertas.map((a) => (
            <p key={a.texto} className="m-0">
              {a.texto}
            </p>
          ))}
        </section>
      )}
    </div>
  );
}

/** O motor escreve um efeito por futuro como "Cenário A: …": a letra vira a marca do cenário, e a frase fica limpa. */
const DO_CENARIO = /^cen[aá]rio ([ABC]):\s*/i;
function Achado({ a, mudo }: { a: Afirmacao; mudo: boolean }) {
  const letra = DO_CENARIO.exec(a.texto)?.[1].toUpperCase() as CenarioId | undefined;
  if (!letra) return <AfirmacaoComEvidencia a={a} semTipo={mudo} emLinha />;
  const texto = a.texto.replace(DO_CENARIO, "");
  return (
    <div className="flex items-start gap-3">
      <span className="sr-only">Cenário {letra}: </span>
      <LetraCenario id={letra} tamanho={24} />
      <div className="min-w-0 flex-1">
        <AfirmacaoComEvidencia a={{ ...a, texto }} semTipo={mudo} emLinha />
      </div>
    </div>
  );
}

/**
 * Conjuntura e atores (FutuRI Lab): o retrato do presente que o policy brief pede em "Contexto", só com o que a análise
 * já tem: o caso em uma ou duas frases, o que está acontecendo (os fatos do diagnóstico, com a fonte; sem eles, os três
 * últimos acontecimentos com data) e os atores com mais relações registradas (não "os mais importantes"). Lado a lado
 * quando há largura. O detalhe continua em Fundamentos.
 */
function ConjunturaEAtores() {
  const { r } = useResultado();
  const contexto = contextoDoCaso(r);
  const fontes = [...new Set(contexto.flatMap((a) => a.evidencias ?? []))];
  const fatos = r.diagnostico?.situacao.slice(0, 3) ?? [];
  const recentes = fatos.length ? [] : fatosDaAnalise(r).slice(-3);
  const atores = atoresCentrais(r, 4);
  const abrirSistema = () => {
    const bloco = document.getElementById("fund-sistema");
    const det = bloco?.querySelector("details");
    if (det && !det.open) det.open = true;
    rolarAte(bloco);
  };
  if (!contexto.length && !fatos.length && !recentes.length && !atores.length) return null;
  return (
    <section aria-labelledby="conjuntura" className="flex flex-col gap-4">
      <TituloDeBloco id="conjuntura" nivel={3}>
        Conjuntura e atores
      </TituloDeBloco>
      {contexto.length > 0 && (
        <div className="flex max-w-[var(--v4-leitura,68ch)] flex-col items-start gap-1">
          <p className="m-0 v3-leitura text-v3-texto">{contexto.map((a) => a.texto).join(" ")}</p>
          {fontes.length > 0 && <VerEvidencia evidencias={fontes} />}
        </div>
      )}
      <div className="@container">
        <div className="grid gap-x-12 gap-y-8 @min-[40rem]:grid-cols-2">
          {fatos.length > 0 && (
            <div className="flex flex-col gap-3">
              <h4 className="m-0 v3-legenda font-medium text-v3-texto-3">O que está acontecendo</h4>
              <ul aria-label="O que está acontecendo" className="m-0 flex list-none flex-col gap-3.5 p-0">
                {fatos.map((a) => (
                  <li key={a.texto}>
                    <AfirmacaoComEvidencia a={a} semTipo={!!a.evidencias?.length} />
                  </li>
                ))}
              </ul>
            </div>
          )}
          {recentes.length > 0 && (
            <div className="flex flex-col gap-3">
              <h4 className="m-0 v3-legenda font-medium text-v3-texto-3">Acontecimentos recentes</h4>
              <ol aria-label="Acontecimentos recentes" className="m-0 flex list-none flex-col gap-3.5 p-0">
                {recentes.map((e) => (
                  <li key={e.id} className="flex flex-col">
                    <span className="v3-legenda text-v3-texto-2 tabular-nums">{e.data}</span>
                    <span className="v3-corpo text-v3-texto">{e.texto}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {atores.length > 0 && (
            <div className="flex flex-col items-start gap-3">
              <h4 className="m-0 v3-legenda font-medium text-v3-texto-3">Atores mais envolvidos</h4>
              <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
                {atores.map((a) => (
                  <li key={a.id} className="flex flex-col">
                    <span className="v3-corpo font-medium text-v3-texto">{a.nome}</span>
                    <span className="line-clamp-2 v3-legenda text-v3-texto-2">{a.papel}</span>
                  </li>
                ))}
              </ul>
              {r.atores.length > atores.length && (
                <button type="button" className="hz-alvo v3-link v3-legenda print:hidden" onClick={abrirSistema}>
                  Ver os {r.atores.length} atores
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * Ajuda e metodologia: as regras que toda análise segue, as etapas do método e as conferências que a Iris faz por conta
 * própria (docs/PROSPECTIVA.md traz o estudo e as fontes). Texto corrido: nada aqui abre, então nada tem divisória.
 */
import type { ReactNode } from "react";
import { Link } from "react-router";
import { CabecalhoDePagina } from "../../components/layout/CabecalhoDePagina";
import { METODO } from "../../config/metodo";
import { ROTAS } from "../../config/rotas";

const PRINCIPIOS = [
  ["Cenários, e não previsões", "Cada futuro é um caminho possível, que depende de condições. A Iris não dá porcentagem: diz em palavras o quanto ele é plausível e por quê."],
  ["Toda frase mostra de onde veio", "Frase com fonte traz o número da fonte, e um toque abre o trecho. Sem fonte, a Iris diz se é inferência ou hipótese."],
  ["Um futuro de referência e dois alternativos", "O de referência segue as tendências de hoje. Os outros dizem o que muda em relação a ele."],
  ["O que contraria também aparece", "Evidências contra e premissas frágeis ficam ao lado das que sustentam cada futuro."],
  ["Datas do futuro são hipóteses", "O ano de um acontecimento num cenário diz quando ele poderia vir. Não é um evento marcado."],
  ["Quem decide é você", "Cada opção é posta à prova nos três futuros. A Iris mostra o resultado e não recomenda nenhuma."],
] as const;

const CONFERENCIAS = [
  ["Quem puxa quem", "Que força move as outras e qual só é movida, em cadeias de até três passos."],
  ["Se o futuro se sustenta", "Se um futuro diz que algo sobe enquanto tudo empurra para baixo, a Iris mostra a contradição."],
  ["Se a opção aguenta", "Onde cada opção funciona, onde pede ajuste e onde falha."],
  ["Se as fontes são independentes", "Dez jornais com a mesma nota de agência contam como uma só confirmação."],
] as const;

function Bloco({ id, titulo, apoio, children }: { id: string; titulo: string; apoio?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 id={id} className="m-0 v3-secao text-v3-texto">
          {titulo}
        </h2>
        {apoio && <p className="m-0 max-w-[60ch] v3-corpo text-v3-texto-2">{apoio}</p>}
      </div>
      {children}
    </section>
  );
}

function Item({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="flex max-w-[46ch] flex-col gap-1">
      <p className="m-0 v3-corpo font-semibold text-v3-texto">{titulo}</p>
      <p className="m-0 v3-corpo text-v3-texto-2">{children}</p>
    </div>
  );
}

const GRADE = "m-0 grid list-none gap-x-12 gap-y-7 p-0 md:grid-cols-2";

export function PaginaAjuda() {
  return (
    <>
      <CabecalhoDePagina titulo="Ajuda e metodologia">Como a Iris monta uma investigação e as regras que ela segue.</CabecalhoDePagina>
      <div className="flex flex-col gap-14">
        <Bloco id="principios" titulo="O que esperar de uma análise">
          <ul className={GRADE}>
            {PRINCIPIOS.map(([titulo, texto]) => (
              <li key={titulo}>
                <Item titulo={titulo}>{texto}</Item>
              </li>
            ))}
          </ul>
        </Bloco>
        <Bloco id="etapas-metodo" titulo="O caminho, em seis etapas">
          <ol className={GRADE}>
            {METODO.map((m, i) => (
              <li key={m.titulo} className="flex gap-3">
                <span aria-hidden="true" className="w-5 shrink-0 v3-corpo text-v3-texto-3 tabular-nums">
                  {i + 1}
                </span>
                <Item titulo={m.titulo}>{m.texto}</Item>
              </li>
            ))}
          </ol>
          <p className="m-0 v3-corpo text-v3-texto-2">
            Cada análise mostra o seu caminho em “Como foi feita?”.{" "}
            <Link to={ROTAS.investigacoes} className="hz-alvo v3-link">
              Ver as investigações
            </Link>
          </p>
        </Bloco>
        <Bloco
          id="conferencias"
          titulo="O que a Iris confere sozinha"
          apoio="O texto é escrito por um modelo de linguagem. As contas são feitas à parte, sempre do mesmo jeito. Quando o resultado depende do peso escolhido, a Iris não afirma nada."
        >
          <ul className={GRADE}>
            {CONFERENCIAS.map(([titulo, texto]) => (
              <li key={titulo}>
                <Item titulo={titulo}>{texto}</Item>
              </li>
            ))}
          </ul>
        </Bloco>
      </div>
    </>
  );
}

export default PaginaAjuda;

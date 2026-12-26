/**
 * Sistema de design: as peças que a interface usa hoje, no tema em que a pessoa está. Serve para achar a peça pronta
 * antes de criar outra. As regras completas ficam em docs/redesign-v3/design-system-v3.md.
 */
import { useState, type ReactNode } from "react";
import { MarcaDaPlataforma } from "../../components/common/Marca";
import { CabecalhoDePagina } from "../../components/layout/CabecalhoDePagina";
import { GlifoDoTipo } from "../../components/relations/motor/Glifos";
import { NOME_DO_TIPO } from "../../components/relations/motor/dados";
import { ORDEM_DOS_TIPOS, SENTIDO_DO_TIPO } from "../../components/relations/motor/rede";
import { SeletorNativo } from "../../components/ui/native-select";
import { Segmentado } from "../../components/ui/segmentado";
import { AvisoV3, ChipEpistemico, COR_CENARIO, EstadoV3, LetraCenario, SENTIDO_DO_ESTATUTO } from "../../components/v3/primitivos";
import type { CenarioId } from "../../types/cenario";

/** O papel de cada cor. O valor muda com o tema; os componentes só conhecem o nome. */
const CORES: { grupo: string; cores: [token: string, papel: string][] }[] = [
  {
    grupo: "Superfícies",
    cores: [
      ["fundo", "a página"],
      ["superficie", "cartões, menu, conversa"],
      ["elevada", "campos e folhas abertas"],
      ["recuo", "item ativo, trecho citado"],
    ],
  },
  {
    grupo: "Texto",
    cores: [
      ["texto", "o que se lê primeiro"],
      ["texto-2", "apoio e descrições"],
      ["texto-3", "datas e legendas"],
    ],
  },
  {
    grupo: "Ação e estado",
    cores: [
      ["acao", "links e o que está escolhido"],
      ["primario", "o botão principal"],
      ["atencao", "hipótese, incerteza, tensão"],
      ["sucesso", "só o que o sistema fez"],
      ["erro", "só o que falhou"],
    ],
  },
  {
    grupo: "Cenários",
    cores: [
      ["cenario-a", "A, continuidade"],
      ["cenario-b", "B, transformação"],
      ["cenario-c", "C, ruptura"],
    ],
  },
];

const TEXTOS: [classe: string, amostra: string, uso: string][] = [
  ["v3-manchete", "Manchete", "a pergunta da análise"],
  ["v3-titulo", "Título", "o nome de cada página"],
  ["hz-titulo-secao", "Seção", "as três partes da análise"],
  ["v3-secao", "Bloco", "o que há dentro de cada parte"],
  ["v3-leitura", "Leitura", "o texto da análise, com até 68 letras por linha"],
  ["v3-corpo", "Corpo", "botões, listas e campos"],
  ["v3-legenda", "Legenda", "datas, fontes e apoio"],
];

const FRASES = ["fato", "inferencia", "hipotese", "incerteza", "limitacao"] as const;
const FUTUROS: [CenarioId, string][] = [
  ["A", "Continuidade"],
  ["B", "Transformação"],
  ["C", "Ruptura"],
];

function Bloco({ id, titulo, apoio, children }: { id: string; titulo: string; apoio?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-6 border-t border-v3-linha pt-8">
      <div className="flex flex-col gap-1">
        <h2 id={id} className="m-0 v3-secao text-v3-texto">
          {titulo}
        </h2>
        {apoio && <p className="m-0 max-w-[68ch] v3-corpo text-v3-texto-2">{apoio}</p>}
      </div>
      {children}
    </section>
  );
}

export function PaginaSistemaDeDesign() {
  const [vista, setVista] = useState("mapa");
  return (
    <div className="flex flex-col gap-10">
      <CabecalhoDePagina titulo="Sistema de design">As peças que a Iris usa hoje, no tema em que você está. Antes de criar uma peça, procure aqui.</CabecalhoDePagina>

      <div className="flex flex-wrap items-center gap-x-10 gap-y-6">
        <MarcaDaPlataforma altura={48} />
        <MarcaDaPlataforma altura={32} />
        <MarcaDaPlataforma simbolo altura={32} />
        <MarcaDaPlataforma simbolo altura={24} />
      </div>

      <Bloco id="ds-cores" titulo="Cores" apoio="Cada cor tem um papel fixo. As dos cenários são as mesmas em todas as telas e nunca enfeitam.">
        <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2 xl:grid-cols-4">
          {CORES.map(({ grupo, cores }) => (
            <div key={grupo} className="flex flex-col gap-3">
              <h3 className="m-0 v3-corpo font-semibold text-v3-texto">{grupo}</h3>
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {cores.map(([token, papel]) => (
                  <li key={token} className="flex items-center gap-3">
                    <span aria-hidden="true" className="size-9 shrink-0 rounded-[10px] border border-v3-linha-forte" style={{ background: `var(--color-v3-${token})` }} />
                    <span className="flex min-w-0 flex-col v3-legenda">
                      <span className="text-v3-texto">{token}</span>
                      <span className="text-v3-texto-3">{papel}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Bloco>

      <Bloco id="ds-texto" titulo="Texto" apoio="Inter em toda a interface. A Source Serif 4 fica no policy brief e nas citações, que são documento.">
        <ul className="m-0 flex list-none flex-col gap-4 p-0">
          {TEXTOS.map(([classe, amostra, uso]) => (
            <li key={classe} className="grid items-baseline gap-x-6 sm:grid-cols-[13rem_minmax(0,1fr)]">
              <span className={`${classe} text-v3-texto`}>{amostra}</span>
              <span className="v3-legenda text-v3-texto-3">{uso}</span>
            </li>
          ))}
        </ul>
      </Bloco>

      <Bloco id="ds-frases" titulo="O que cada frase é" apoio="Forma e palavra, nunca só cor.">
        <dl className="m-0 grid gap-x-10 gap-y-4 lg:grid-cols-2">
          {FRASES.map((tipo) => (
            <div key={tipo} className="grid items-baseline gap-x-4 gap-y-1 sm:grid-cols-[8.5rem_minmax(0,1fr)]">
              <dt>
                <ChipEpistemico tipo={tipo} />
              </dt>
              <dd className="m-0 v3-corpo text-v3-texto-2">{SENTIDO_DO_ESTATUTO[tipo]}</dd>
            </div>
          ))}
        </dl>
        <ul className="m-0 flex list-none flex-wrap gap-x-8 gap-y-3 p-0">
          {FUTUROS.map(([id, nome]) => (
            <li key={id} className="flex items-center gap-2.5 v3-corpo">
              <LetraCenario id={id} />
              <span className={COR_CENARIO[id].texto}>{nome}</span>
            </li>
          ))}
        </ul>
      </Bloco>

      <Bloco id="ds-relacoes" titulo="Relações entre atores" apoio="No mapa, na legenda e nas listas, o mesmo símbolo.">
        <dl className="m-0 grid gap-x-10 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
          {ORDEM_DOS_TIPOS.map((tipo) => (
            <div key={tipo} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 v3-corpo">
              <GlifoDoTipo tipo={tipo} tamanho={18} className="mt-1 text-v3-texto-2" />
              <dt className="text-v3-texto">{NOME_DO_TIPO[tipo]}</dt>
              <dd className="col-start-2 m-0 v3-legenda text-v3-texto-3">{SENTIDO_DO_TIPO[tipo]}</dd>
            </div>
          ))}
        </dl>
      </Bloco>

      <Bloco id="ds-pecas" titulo="Peças">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="v3-botao v3-botao-primario">
            Principal
          </button>
          <button type="button" className="v3-botao v3-botao-secundario">
            Secundário
          </button>
          <button type="button" className="v3-botao v3-botao-fantasma">
            Discreto
          </button>
          <button type="button" className="v3-botao v3-botao-perigo">
            Apagar
          </button>
          <button type="button" className="v3-botao v3-botao-primario" aria-disabled="true">
            Desligado
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <Segmentado
            rotulo="Exemplo de escolha"
            valor={vista}
            onMudar={setVista}
            opcoes={[
              { id: "mapa", conteudo: "Mapa" },
              { id: "comparar", conteudo: "Comparar" },
              { id: "tabela", conteudo: "Tabela" },
            ]}
          />
          <SeletorNativo aria-label="Exemplo de filtro" defaultValue="">
            <option value="">Qualquer idioma</option>
            <option value="pt">Português</option>
            <option value="en">Inglês</option>
          </SeletorNativo>
          <input aria-label="Exemplo de campo" className="v3-campo w-full sm:w-64" placeholder="Buscar no acervo" />
        </div>
        <AvisoV3 titulo="Aviso">Diz o que aconteceu e o que fazer.</AvisoV3>
        <EstadoV3 titulo="Tela vazia">Diz o que falta e o próximo passo. Nunca mostra dado inventado.</EstadoV3>
      </Bloco>
    </div>
  );
}

export default PaginaSistemaDeDesign;

import { useState } from "react";
import { GramaticaDeRelacoes, LegendaEpistemica } from "../../components/relations/Gramatica";
import { Aviso } from "../../components/common/Aviso";
import { Esqueleto } from "../../components/common/Carregando";
import { EstadoVazio } from "../../components/common/EstadoVazio";
import { Origem } from "../../components/common/Origem";
import { LinhaHorizonte } from "../../components/research/consulta/LinhaHorizonte";
import { Marca, SimboloIris } from "../../components/common/Marca";
import { Secao } from "../../components/common/Secao";
import { CabecalhoDePagina } from "../../components/layout/CabecalhoDePagina";
import { SeloStatus } from "../../components/research/base-cientifica/StatusDocumento";
import { MARCA } from "../../config/marca";
import { MarcaDaPlataforma } from "../../components/common/Marca";
import { AvisoV3, ChipEpistemico, EstadoV3, LetraCenario, MarcaCenario } from "../../components/v3/primitivos";

/** Valores do tema escuro / claro. Os componentes usam só o token; o tema troca o valor. */
const CORES: { token: string; hex: string; papel: string }[] = [
  { token: "abismo", hex: "#080C12 / #F1F3F6", papel: "Fundo. O espaço cartográfico onde tudo se apoia." },
  { token: "institucional", hex: "#0F1620 / #FAFBFC", papel: "Cartões e painéis (separados pelo tom, não por contorno)." },
  { token: "grafite", hex: "#16202C / #E5E9EF", papel: "Superfícies elevadas, controles, estados ativos da navegação." },
  { token: "texto", hex: "#E3E8EF / #182234", papel: "Texto principal e fatos observados (sem branco ou preto puros)." },
  { token: "texto-2", hex: "#AAB5C5 / #3A4759", papel: "Texto secundário e inferências." },
  { token: "texto-3", hex: "#94A0B4 / #556276", papel: "Metadados, legendas, origem dos números." },
  { token: "ciano", hex: "#52C7E8 / #0A6F91", papel: "Interação, seleção, conexão, vínculo com fonte." },
  { token: "ambar", hex: "#E9B45B / #8A5600", papel: "Incerteza, hipótese, cenário, horizonte. Nunca seleção." },
  { token: "ouro", hex: "#F2C45A / #8A6A00", papel: "Acento herdado da landing: o núcleo da análise (cenários), etapas concluídas e a ação de enviar. Nunca indica seleção ou foco (são ciano) e nunca substitui o âmbar da hipótese." },
  { token: "positivo", hex: "#6CCB9A / #1B6F45", papel: "Só estados operacionais reais (ex.: sistema no ar)." },
  { token: "negativo", hex: "#EF8A7C / #A8352A", papel: "Só falhas reais (ex.: processamento falhou)." },
];

/** Tamanhos no padrão (16 px); "Confortável" e "Ampliada" multiplicam o texto por 1,125 e 1,25. */
const TIPOS: { classe: string; nome: string; uso: string; exemplo: string }[] = [
  { classe: "font-editorial text-manchete", nome: "Manchete · 40 Inter regular", uso: "Mensagem editorial do início", exemplo: "Entenda o presente." },
  { classe: "font-editorial text-titulo", nome: "Título · 30 Inter regular", uso: "Título de página e de seção da análise", exemplo: "Três futuros possíveis" },
  { classe: "font-editorial text-secao", nome: "Seção · 21 Inter", uso: "Síntese, títulos de painel e de cartão", exemplo: "Pragmatismo alinhado" },
  { classe: "text-leitura", nome: "Leitura · 17/1,65 Inter", uso: "Texto analítico e subtítulos", exemplo: "A política externa brasileira entre o multilateralismo e a autonomia." },
  { classe: "text-corpo", nome: "Corpo · 16/1,6 Inter", uso: "Interface, navegação, texto denso", exemplo: "Enviar documento" },
  { classe: "text-legenda text-texto-2", nome: "Legenda · 14/1,5 Inter", uso: "Metadados e textos de apoio", exemplo: "Revista Brasileira de Política Internacional · 2023" },
  { classe: "font-dados text-micro text-texto-3", nome: "Dados · 13 mono", uso: "Coordenadas, datas, origem dos dados", exemplo: "15°47′S 47°52′W · sha-256 3e8b…41cc" },
];

/** A referência anterior (v2): continua valendo para a landing e o mapa, que não mudam no v3. */
function ReferenciaAnterior() {
  const [ficha, setFicha] = useState(true);
  return (
    <div className="flex flex-col gap-12">
      <p className="text-corpo text-texto-2">{MARCA.conceito} Cada elemento visual tem uma função; cada cor tem um significado fixo.</p>

      <Secao id="ds-marca" titulo="Marca">
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-end gap-8">
            <SimboloIris tamanho={72} />
            <Marca altura={40} />
            <span className="rounded-padrao bg-white p-3">
              <Marca altura={28} tom="claro" />
            </span>
          </div>
          <p className="max-w-[64ch] text-corpo text-texto-2">
            Uma íris que olha para fora do próprio círculo. O anel aberto é o sistema observado; a pupila,
            voltada para o vão, é o olhar analítico; o nó em ciano é o que se investiga: o outro ator, a
            relação, o futuro. Wordmark em Source Serif 4, convertido em curvas. Versões para fundo escuro e
            claro em <code className="font-dados text-micro">public/recursos/icones/marca/</code>; favicon em{" "}
            <code className="font-dados text-micro">public/favicon.svg</code>.
          </p>
        </div>
      </Secao>

      <Secao id="ds-cores" titulo="Cores" subtitulo="Paleta fechada. Verde e vermelho nunca decoram.">
        <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {CORES.map((c) => (
            <li key={c.token} className="grid grid-cols-[44px_minmax(0,1fr)] gap-3">
              <span className="size-11 rounded-padrao border border-linha-forte" style={{ background: `var(--color-${c.token})` }} aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-corpo text-texto">
                  {c.token} <code className="font-dados text-micro text-texto-3">{c.hex}</code>
                </span>
                <span className="block text-legenda text-texto-2">{c.papel}</span>
              </span>
            </li>
          ))}
        </ul>
      </Secao>

      <Secao id="ds-tipos" titulo="Tipografia" subtitulo="Inter em tudo (títulos em peso regular e espaçamento apertado, como na landing), IBM Plex Mono (dados). Números tabulares. Nada abaixo de 13 px.">
        <ul className="flex flex-col">
          {TIPOS.map((t) => (
            <li key={t.nome} className="grid gap-2 border-b border-linha py-4 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-6">
              <span className="flex flex-col">
                <span className="text-legenda text-texto">{t.nome}</span>
                <span className="text-micro text-texto-3">{t.uso}</span>
              </span>
              <span className={`min-w-0 text-texto [overflow-wrap:anywhere] ${t.classe}`}>{t.exemplo}</span>
            </li>
          ))}
        </ul>
      </Secao>

      <Secao id="ds-epistemico" titulo="Linguagem epistêmica" subtitulo="Toda afirmação diz o que ela é. Forma + rótulo, nunca só cor.">
        <LegendaEpistemica />
      </Secao>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-8">
        <Secao id="ds-relacoes" titulo="Relações entre atores">
          <GramaticaDeRelacoes />
        </Secao>
        <Secao id="ds-horizonte" titulo="Horizonte temporal">
          <LinhaHorizonte anos={10} />
        </Secao>
      </div>

      <Secao id="ds-componentes" titulo="Componentes">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="flex flex-col gap-3">
            <p className="rotulo">Botões</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="botao botao-primario">Primário</button>
              <button type="button" className="botao botao-secundario">Secundário</button>
              <button type="button" className="botao botao-fantasma">Fantasma</button>
              <button type="button" className="botao botao-perigo">Remover</button>
              <button type="button" className="botao botao-secundario" disabled>
                Indisponível
              </button>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <p className="rotulo">Fichas</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="ficha" aria-pressed={ficha} onClick={() => setFicha((x) => !x)}>
                Diplomacia
              </button>
              <button type="button" className="ficha" aria-pressed={false}>
                Segurança
              </button>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <p className="rotulo">Estado do documento</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <SeloStatus status="pending" />
              <SeloStatus status="processing" />
              <SeloStatus status="completed" />
              <SeloStatus status="failed" />
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <p className="rotulo">Campo</p>
            <label htmlFor="ds-campo" className="text-legenda text-texto-2">
              Pergunta de investigação
            </label>
            <input id="ds-campo" className="campo" placeholder="Como a disputa por semicondutores…" />
          </div>
          <div className="flex flex-col gap-3">
            <p className="rotulo">Avisos</p>
            <Aviso tom="neutro">Informação neutra.</Aviso>
            <Aviso tom="incerteza">Atenção analítica: evidências divergentes.</Aviso>
            <Aviso tom="atencao">Aviso do sistema: recurso ainda indisponível.</Aviso>
            <Aviso tom="erro">O processamento falhou.</Aviso>
            <Aviso tom="sucesso">Documento processado.</Aviso>
          </div>
          <div className="flex flex-col gap-3">
            <p className="rotulo">Carregamento, origem e vazio</p>
            <Esqueleto className="h-4 w-3/4" />
            <Esqueleto className="h-4 w-1/2" />
            <Origem>GET /documents → total</Origem>
            <EstadoVazio titulo="Nada aqui ainda" marcador={{ tipo: "limitacao" }}>
              Um estado vazio diz o que vai aparecer e por que ainda não apareceu.
            </EstadoVazio>
          </div>
        </div>
      </Secao>

      <Secao id="ds-movimento" titulo="Movimento">
        <ul className="grid gap-x-6 gap-y-4 text-legenda text-texto-2 sm:grid-cols-2 lg:grid-cols-3">
          <li>
            <span className="block text-corpo text-texto">140 ms · toque</span>Botões e fichas encolhem para 0,97: a interface ouviu.
          </li>
          <li>
            <span className="block text-corpo text-texto">180 ms · cor</span>Cores, bordas e foco, com curva suave.
          </li>
          <li>
            <span className="block text-corpo text-texto">240 ms · estado</span>O cone de incerteza abre e fecha com o horizonte escolhido.
          </li>
          <li>
            <span className="block text-corpo text-texto">400 / 200 ms · gaveta</span>Entra e sai pela mesma borda; a saída é mais rápida.
          </li>
          <li>
            <span className="block text-corpo text-texto">400 / 200 ms · notificação</span>Sobe de baixo e desce ao sair; pode ser interrompida.
          </li>
          <li>
            <span className="block text-corpo text-texto">1,1 s · uma vez</span>Na landing, as trajetórias se abrem do presente para o horizonte.
          </li>
        </ul>
        <p className="mt-3 max-w-[70ch] text-micro text-texto-3">
          Sem animação: busca aberta pelo teclado, troca de página no leitor e dados de gráficos (quem lê
          não deve ver números se mexendo). Com “reduzir movimento”, fica só a opacidade.
        </p>
      </Secao>
    </div>
  );
}

// ================================================================== v3 · Editorial analítico

const CORES_V3 = [
  ["fundo", "página (papel / noite petróleo)"],
  ["superficie", "cartões, painéis, sidebar, chat"],
  ["elevada", "campos, menus, folhas"],
  ["recuo", "hover, item ativo, trecho citado"],
  ["texto", "texto principal"],
  ["texto-2", "apoio, descrições"],
  ["texto-3", "metadados, rótulos"],
  ["acao", "links, seleção, referências [n]"],
  ["primario", "botão primário, parada ativa"],
  ["atencao", "hipótese, incerteza, alerta"],
  ["cenario-a", "cenário A (só fio, letra e rótulo)"],
  ["cenario-b", "cenário B"],
  ["cenario-c", "cenário C"],
  ["sucesso", "só estado real do sistema"],
  ["erro", "só erro real do sistema"],
  ["vinho", "assinatura editorial pequena (um por tela)"],
] as const;

export function PaginaSistemaDeDesign() {
  return (
    <div className="flex flex-col gap-12">
      <CabecalhoDePagina rotulo="Referência" titulo="Design system v3 · Editorial analítico">
        Tokens --color-v3-* sob .iris-v3, nos dois temas. Especificação completa em docs/redesign-v3/design-system-v3.md e no Figma.
      </CabecalhoDePagina>
      <section aria-labelledby="ds3-marca" className="flex flex-col gap-4">
        <h2 id="ds3-marca" className="m-0 v3-secao text-v3-texto">
          Marca
        </h2>
        <div className="flex flex-wrap items-end gap-8">
          <MarcaDaPlataforma altura={40} />
          <MarcaDaPlataforma simbolo altura={32} />
          <MarcaDaPlataforma simbolo altura={24} />
        </div>
        <p className="m-0 v3-legenda text-v3-texto-3">Petróleo no claro, papel no escuro; até 24 px, a versão simplificada. A landing continua com a marca anterior.</p>
      </section>
      <section aria-labelledby="ds3-cores" className="flex flex-col gap-4">
        <h2 id="ds3-cores" className="m-0 v3-secao text-v3-texto">
          Cores
        </h2>
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {CORES_V3.map(([t, papel]) => (
            <li key={t} className="flex items-center gap-3 rounded-[4px] border border-v3-linha p-2.5">
              <span aria-hidden="true" className="size-8 shrink-0 rounded-[4px] border border-v3-linha" style={{ background: `var(--color-v3-${t})` }} />
              <span className="flex min-w-0 flex-col">
                <code className="v3-dados text-v3-texto">{t}</code>
                <span className="v3-legenda text-v3-texto-3">{papel}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="ds3-tipos" className="flex flex-col gap-3">
        <h2 id="ds3-tipos" className="m-0 v3-secao text-v3-texto">
          Tipografia
        </h2>
        <p className="m-0 v3-manchete">Manchete · Source Serif 4</p>
        <p className="m-0 v3-titulo">Título · Source Serif 4</p>
        <p className="m-0 v3-sintese">Síntese · a conclusão central em 21 px.</p>
        <p className="m-0 v3-leitura">Leitura · Inter 17/1,65 para o texto analítico.</p>
        <p className="m-0 v3-rotulo text-v3-texto-3">Rótulo · Inter 13 caixa alta</p>
        <p className="m-0 v3-dados text-v3-texto-3">Dados · IBM Plex Mono 13 · 2027 – 2030</p>
      </section>
      <section aria-labelledby="ds3-comp" className="flex flex-col gap-4">
        <h2 id="ds3-comp" className="m-0 v3-secao text-v3-texto">
          Componentes
        </h2>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="v3-botao v3-botao-primario">
            Primário
          </button>
          <button type="button" className="v3-botao v3-botao-secundario">
            Secundário
          </button>
          <button type="button" className="v3-botao v3-botao-fantasma">
            Fantasma
          </button>
          <button type="button" className="v3-botao v3-botao-primario" aria-disabled="true">
            Desabilitado
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <ChipEpistemico tipo="fato" />
          <ChipEpistemico tipo="inferencia" />
          <ChipEpistemico tipo="hipotese" />
          <ChipEpistemico tipo="incerteza" />
        </div>
        <div className="flex flex-wrap gap-4">
          {(["A", "B", "C"] as const).map((c) => (
            <span key={c} className="inline-flex items-center gap-2">
              <LetraCenario id={c} />
              <MarcaCenario id={c} />
            </span>
          ))}
        </div>
        <AvisoV3 titulo="Alerta da análise">Âmbar e triângulo: forma e palavra, nunca só cor.</AvisoV3>
        <EstadoV3 titulo="Estado vazio honesto">Diz o que falta e o próximo passo. Nunca dado simulado.</EstadoV3>
      </section>
      <details className="v3-expansivel rounded-[8px] border border-v3-linha p-5">
        <summary className="v3-subtitulo text-v3-texto">Referência anterior (v2): landing e mapa de relações</summary>
        <div className="escopo-mapa mt-5 rounded-[8px] p-5">
          <ReferenciaAnterior />
        </div>
      </details>
    </div>
  );
}

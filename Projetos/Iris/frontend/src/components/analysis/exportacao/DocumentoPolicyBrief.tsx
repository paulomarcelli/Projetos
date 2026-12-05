/**
 * O policy brief como documento (folha A4 na tela, páginas A4 na impressão). Só apresenta o que
 * lib/policy-brief/gerar.ts montou: nenhum texto de conteúdo nasce aqui. Campos pendentes viram espaços tracejados
 * com a dica do que o grupo escreve.
 *
 * Edição: dentro do ContextoDeEdicao, os textos da folha são editáveis (contentEditable em texto puro). A estrutura
 * vem sempre do brief ORIGINAL e o texto inicial vem das edições guardadas; assim digitar não recria o campo nem tira
 * o cursor do lugar. Sem o contexto, o documento é só leitura.
 */
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { A_PREENCHER, ehPendente, type Item, type ListaOuPendente, type Pendente, type PolicyBrief } from "../../../lib/policy-brief/tipos";
import type { Edicoes, TipoDeCampo } from "../../../lib/policy-brief/edicao";

export const ContextoDeEdicao = createContext<{
  edicoes: Edicoes;
  editar: (caminho: string, tipo: TipoDeCampo, valor: string | null) => void;
  /** Muda quando as edições são desfeitas: os campos voltam ao texto original. */
  versao: number;
} | null>(null);

const lerTexto = (el: HTMLElement) => (typeof el.innerText === "string" ? el.innerText : (el.textContent ?? "")).replace(/\u00a0/g, " ");

function Editavel({
  caminho,
  tipo,
  original,
  rotulo,
  dica,
  bloco = false,
  linhas,
}: {
  caminho: string;
  tipo: TipoDeCampo;
  original: string;
  rotulo: string;
  dica?: string;
  bloco?: boolean;
  linhas?: number;
}) {
  const ctx = useContext(ContextoDeEdicao);
  const ref = useRef<HTMLElement | null>(null);
  const inicial = ctx?.edicoes[caminho]?.valor ?? original;
  const [cheio, setCheio] = useState(inicial.trim() !== "");
  const versao = ctx?.versao ?? 0;
  useEffect(() => {
    if (ref.current) ref.current.textContent = inicial;
    setCheio(inicial.trim() !== "");
    // só ao montar e quando as edições são desfeitas: reescrever a cada tecla tiraria o cursor do lugar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [versao]);
  const Tag = bloco ? "div" : "span";
  const pendente = dica !== undefined;
  const vazio = pendente && !cheio;
  const textoDica = pendente ? `${A_PREENCHER}: ${dica}` : undefined;
  if (!ctx) {
    if (vazio)
      return bloco ? (
        <p className="pb-pendente" style={{ minHeight: `${(linhas ?? 2) * 1.6 + 1}em` }}>
          <span className="pb-pendente-rotulo">{A_PREENCHER}:</span> {dica}
        </p>
      ) : (
        <span className="pb-pendente-inline">{textoDica}</span>
      );
    return <Tag className="pb-texto">{original}</Tag>;
  }
  const classe = ["pb-editavel", bloco ? "pb-editavel-bloco" : "", vazio ? (bloco ? "pb-pendente pb-vazio" : "pb-pendente-inline pb-vazio") : pendente ? "pb-preenchido" : ""].filter(Boolean).join(" ");
  return (
    <Tag
      ref={(el: HTMLElement | null) => {
        ref.current = el;
      }}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      role="textbox"
      aria-multiline={tipo !== "texto"}
      aria-label={rotulo}
      spellCheck
      data-dica={textoDica}
      data-campo={caminho}
      className={classe}
      style={vazio && bloco ? { minHeight: `${(linhas ?? 2) * 1.6 + 1}em` } : undefined}
      onInput={(e) => {
        const v = lerTexto(e.currentTarget);
        setCheio(v.trim() !== "");
        ctx.editar(caminho, tipo, v);
      }}
      onBlur={(e) => {
        // campo da Iris apagado por inteiro volta ao texto original (o grupo não perde o conteúdo sem querer)
        const v = lerTexto(e.currentTarget);
        if (!pendente && v.trim() === "") {
          e.currentTarget.textContent = original;
          setCheio(original.trim() !== "");
          ctx.editar(caminho, tipo, null);
        }
      }}
    />
  );
}

function CampoDoGrupo({ caminho, p, linhas = 2, tipo = "paragrafos", rotulo }: { caminho: string; p: Pendente; linhas?: number; tipo?: TipoDeCampo; rotulo: string }) {
  return <Editavel caminho={caminho} tipo={tipo} original="" dica={p.dica} bloco linhas={linhas} rotulo={rotulo} />;
}

function Lista({ caminho, l, linhas, rotulo }: { caminho: string; l: ListaOuPendente; linhas?: number; rotulo: string }) {
  if (ehPendente(l)) return <CampoDoGrupo caminho={caminho} p={l} linhas={linhas} tipo="lista" rotulo={`${rotulo} (um item por linha)`} />;
  return (
    <ul className="pb-lista">
      {(l as Item[]).map((i, n) => (
        <li key={`${i.titulo}-${n}`}>
          {i.titulo && <strong>{i.titulo}. </strong>}
          <Editavel caminho={`${caminho}.${n}.texto`} tipo="texto" original={i.texto} rotulo={`${rotulo}: ${i.titulo || `item ${n + 1}`}`} />
        </li>
      ))}
    </ul>
  );
}

function Paragrafos({ caminho, x, linhas, rotulo }: { caminho: string; x: string[] | Pendente; linhas?: number; rotulo: string }) {
  if (ehPendente(x)) return <CampoDoGrupo caminho={caminho} p={x} linhas={linhas} rotulo={rotulo} />;
  return <Editavel caminho={caminho} tipo="paragrafos" original={x.join("\n\n")} bloco rotulo={rotulo} />;
}

function Valor({ caminho, x, rotulo }: { caminho: string; x: string | Pendente; rotulo: string }) {
  return ehPendente(x) ? <Editavel caminho={caminho} tipo="texto" original="" dica={x.dica} rotulo={rotulo} /> : <Editavel caminho={caminho} tipo="texto" original={x} rotulo={rotulo} />;
}

export function DocumentoPolicyBrief({ brief: b, idTitulo }: { brief: PolicyBrief; idTitulo: string }) {
  const c = b.capa;
  return (
    <article className="pb-folha" lang="pt-BR">
      <header className="pb-capa">
        <p className="pb-sobretitulo">Policy brief{c.natureza ? ` · ${c.natureza}` : ""}</p>
        <h1 id={idTitulo} className="pb-titulo">
          <Editavel caminho="capa.titulo" tipo="texto" original={c.titulo} rotulo="Título" />
        </h1>
        <dl className="pb-ficha">
          <dt>Tema</dt>
          <dd>
            <Valor caminho="capa.tema" x={c.tema} rotulo="Tema" />
          </dd>
          <dt>Região</dt>
          <dd>
            <Valor caminho="capa.regiao" x={c.regiao} rotulo="Região" />
          </dd>
          <dt>Atores</dt>
          <dd>
            <Valor caminho="capa.atores" x={c.atores} rotulo="Atores" />
          </dd>
          <dt>Horizonte temporal</dt>
          <dd>
            <Valor caminho="capa.horizonte" x={c.horizonte} rotulo="Horizonte temporal" />
          </dd>
          <dt>Data</dt>
          <dd>{c.data}</dd>
          <dt>Autoria: grupo</dt>
          <dd>
            {ehPendente(c.autoria) ? <CampoDoGrupo caminho="capa.autoria" p={c.autoria} linhas={3} tipo="texto" rotulo="Autoria: nomes do grupo" /> : <Valor caminho="capa.autoria" x={c.autoria} rotulo="Autoria" />}
          </dd>
          {c.parceria && (
            <>
              <dt>Em parceria com</dt>
              <dd>{c.parceria}</dd>
            </>
          )}
        </dl>
        <p className="pb-origem">{c.origem}.</p>
      </header>

      <section className="pb-secao" aria-labelledby="pb-sumario">
        <h2 id="pb-sumario">Sumário executivo</h2>
        <Paragrafos caminho="sumario" x={b.sumario} linhas={5} rotulo="Sumário executivo" />
      </section>

      <section className="pb-secao" aria-labelledby="pb-conjuntura">
        <h2 id="pb-conjuntura">Análise de conjuntura</h2>
        <h3>Recorte definido pelo grupo</h3>
        <dl className="pb-ficha pb-ficha-recorte">
          <dt>Região ou recorte espacial</dt>
          <dd>
            <Valor caminho="contexto.recorte.regiao" x={b.contexto.recorte.regiao} rotulo="Região ou recorte espacial" />
          </dd>
          <dt>Horizonte temporal</dt>
          <dd>
            <Valor caminho="contexto.recorte.horizonte" x={b.contexto.recorte.horizonte} rotulo="Horizonte temporal do recorte" />
          </dd>
          <dt>Atores principais</dt>
          <dd>
            <Valor caminho="contexto.recorte.atores" x={b.contexto.recorte.atores} rotulo="Atores principais" />
          </dd>
        </dl>
        <h3>Forças e tendências</h3>
        <Lista caminho="contexto.forcas" l={b.contexto.forcas} rotulo="Forças e tendências" />
        <h3>Incertezas críticas</h3>
        <Lista caminho="contexto.incertezas" l={b.contexto.incertezas} rotulo="Incertezas críticas" />
      </section>

      <section className="pb-secao" aria-labelledby="pb-atores">
        <h2 id="pb-atores">Atores</h2>
        <Lista caminho="contexto.atores" l={b.contexto.atores} rotulo="Atores" />
      </section>

      <section className="pb-secao" aria-labelledby="pb-cenarios">
        <h2 id="pb-cenarios">Contrafactuais (cenários)</h2>
        <p className="pb-nota">A: continuidade · B: transformação · C: ruptura. A plausibilidade vai em palavras, nunca em número.</p>
        {b.cenarios.map((x, i) => (
          <section key={x.arquetipo} className="pb-cenario" data-cenario={x.id} aria-labelledby={`pb-cenario-${x.id}`}>
            <h3 id={`pb-cenario-${x.id}`}>
              <span className="pb-cenario-rotulo">
                Cenário {x.id} · {x.arquetipo}
              </span>
              {x.nome && <span className="pb-cenario-nome">{x.nome}</span>}
            </h3>
            <h4>Narrativa</h4>
            <Paragrafos caminho={`cenarios.${i}.narrativa`} x={x.narrativa} linhas={5} rotulo={`Narrativa do cenário ${x.id}`} />
            <h4>Sinais a observar</h4>
            <Lista caminho={`cenarios.${i}.sinais`} l={x.sinais} linhas={3} rotulo={`Sinais do cenário ${x.id}`} />
            <h4>Implicações</h4>
            <Lista caminho={`cenarios.${i}.implicacoes`} l={x.implicacoes} linhas={3} rotulo={`Implicações do cenário ${x.id}`} />
            <h4>Plausibilidade (em palavras)</h4>
            {ehPendente(x.plausibilidade) ? (
              <CampoDoGrupo caminho={`cenarios.${i}.plausibilidade`} p={x.plausibilidade} tipo="texto" rotulo={`Plausibilidade do cenário ${x.id}`} />
            ) : (
              <Editavel caminho={`cenarios.${i}.plausibilidade`} tipo="texto" original={x.plausibilidade} bloco rotulo={`Plausibilidade do cenário ${x.id}`} />
            )}
          </section>
        ))}
      </section>

      <section className="pb-secao" aria-labelledby="pb-implicacoes">
        <h2 id="pb-implicacoes">Implicações e recomendações</h2>
        <h3>Implicações</h3>
        <Lista caminho="implicacoes" l={b.implicacoes} linhas={4} rotulo="Implicações" />
        <h3>Recomendações</h3>
        <Lista caminho="recomendacoes" l={b.recomendacoes} linhas={6} rotulo="Recomendações" />
      </section>

      <section className="pb-secao" aria-labelledby="pb-referencias">
        <h2 id="pb-referencias">Fundamentos e referências</h2>
        <p className="pb-nota">Referências no formato da ABNT (NBR 6023), com os dados que a análise guarda. Confira cada uma e complete a data de acesso.</p>
        {b.referencias.length ? (
          <ol className="pb-referencias">
            {b.referencias.map((r) => (
              <li key={r.id}>
                {r.antes}
                <strong>{r.destaque}</strong>
                {r.depois}
              </li>
            ))}
          </ol>
        ) : (
          <p className="pb-pendente">
            <span className="pb-pendente-rotulo">{A_PREENCHER}:</span> a análise não trouxe fontes; liste as referências do grupo em ABNT
          </p>
        )}
      </section>

      <section className="pb-secao pb-anexo" aria-labelledby="pb-anexo">
        <h2 id="pb-anexo">Anexo: uso de IA e fontes</h2>
        {b.anexo.declaracao.map((t, n) => (
          <p key={n}>{t}</p>
        ))}
        {b.anexo.metodos.length > 0 && (
          <>
            <h3>Métodos aplicados pela Iris</h3>
            <Lista caminho="anexo.metodos" l={b.anexo.metodos} rotulo="Métodos" />
          </>
        )}
        {b.anexo.limitacoes.length > 0 && (
          <>
            <h3>Limitações declaradas</h3>
            <ul className="pb-lista">
              {b.anexo.limitacoes.map((l, n) => (
                <li key={n}>{l}</li>
              ))}
            </ul>
          </>
        )}
        <h3>Fontes usadas pela análise</h3>
        {b.anexo.fontes.length ? (
          <ul className="pb-lista">
            {b.anexo.fontes.map((f, n) => (
              <li key={n}>
                {f.titulo} ({f.veiculo}): {f.conferencia}
              </li>
            ))}
          </ul>
        ) : (
          <p>Nenhuma fonte na análise.</p>
        )}
        <h3>O que o grupo validou</h3>
        {b.anexo.validacao.map((v, i) => (
          <div key={v.pergunta} className="pb-validacao">
            <p className="pb-pergunta">{v.pergunta}</p>
            {ehPendente(v.campo) ? <CampoDoGrupo caminho={`anexo.validacao.${i}.campo`} p={v.campo} linhas={4} rotulo={v.pergunta} /> : <Valor caminho={`anexo.validacao.${i}.campo`} x={v.campo} rotulo={v.pergunta} />}
          </div>
        ))}
      </section>
    </article>
  );
}

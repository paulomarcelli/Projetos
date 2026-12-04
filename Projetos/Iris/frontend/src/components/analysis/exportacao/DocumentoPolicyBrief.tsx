/**
 * O policy brief como documento (folha A4 na tela, páginas A4 na impressão). Só apresenta o que
 * lib/policy-brief/gerar.ts montou: nenhum texto de conteúdo nasce aqui. Campos pendentes viram espaços tracejados
 * com a dica do que o grupo escreve.
 */
import { A_PREENCHER, ehPendente, type Item, type ListaOuPendente, type Pendente, type PolicyBrief } from "../../../lib/policy-brief/tipos";

function CampoDoGrupo({ p, linhas = 2 }: { p: Pendente; linhas?: number }) {
  return (
    <p className="pb-pendente" style={{ minHeight: `${linhas * 1.6 + 1}em` }}>
      <span className="pb-pendente-rotulo">{A_PREENCHER}:</span> {p.dica}
    </p>
  );
}

function Lista({ l, linhas }: { l: ListaOuPendente; linhas?: number }) {
  if (ehPendente(l)) return <CampoDoGrupo p={l} linhas={linhas} />;
  return (
    <ul className="pb-lista">
      {(l as Item[]).map((i, n) => (
        <li key={`${i.titulo}-${n}`}>
          <strong>{i.titulo}.</strong> {i.texto}
        </li>
      ))}
    </ul>
  );
}

function Paragrafos({ x, linhas }: { x: string[] | Pendente; linhas?: number }) {
  if (ehPendente(x)) return <CampoDoGrupo p={x} linhas={linhas} />;
  return (
    <>
      {x.map((t, n) => (
        <p key={n}>{t}</p>
      ))}
    </>
  );
}

const valor = (x: string | Pendente) => (ehPendente(x) ? <span className="pb-pendente-inline">{A_PREENCHER}: {x.dica}</span> : x);

export function DocumentoPolicyBrief({ brief: b, idTitulo }: { brief: PolicyBrief; idTitulo: string }) {
  const c = b.capa;
  return (
    <article className="pb-folha" lang="pt-BR">
      <header className="pb-capa">
        <p className="pb-sobretitulo">Policy brief{c.natureza ? ` · ${c.natureza}` : ""}</p>
        <h1 id={idTitulo} className="pb-titulo">
          {c.titulo}
        </h1>
        <dl className="pb-ficha">
          <dt>Tema</dt>
          <dd>{valor(c.tema)}</dd>
          <dt>Região</dt>
          <dd>{valor(c.regiao)}</dd>
          <dt>Atores</dt>
          <dd>{valor(c.atores)}</dd>
          <dt>Horizonte temporal</dt>
          <dd>{valor(c.horizonte)}</dd>
          <dt>Data</dt>
          <dd>{c.data}</dd>
          <dt>Autoria: grupo</dt>
          <dd>
            <CampoDoGrupo p={c.autoria} linhas={3} />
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
        <Paragrafos x={b.sumario} linhas={5} />
      </section>

      <section className="pb-secao" aria-labelledby="pb-conjuntura">
        <h2 id="pb-conjuntura">Análise de conjuntura</h2>
        <h3>Recorte definido pelo grupo</h3>
        <dl className="pb-ficha pb-ficha-recorte">
          <dt>Região ou recorte espacial</dt>
          <dd>{valor(b.contexto.recorte.regiao)}</dd>
          <dt>Horizonte temporal</dt>
          <dd>{valor(b.contexto.recorte.horizonte)}</dd>
          <dt>Atores principais</dt>
          <dd>{valor(b.contexto.recorte.atores)}</dd>
        </dl>
        <h3>Forças e tendências</h3>
        <Lista l={b.contexto.forcas} />
        <h3>Incertezas críticas</h3>
        <Lista l={b.contexto.incertezas} />
      </section>

      <section className="pb-secao" aria-labelledby="pb-atores">
        <h2 id="pb-atores">Atores</h2>
        <Lista l={b.contexto.atores} />
      </section>

      <section className="pb-secao" aria-labelledby="pb-cenarios">
        <h2 id="pb-cenarios">Contrafactuais (cenários)</h2>
        <p className="pb-nota">A: continuidade · B: transformação · C: ruptura. A plausibilidade vai em palavras, nunca em número.</p>
        {b.cenarios.map((x) => (
          <section key={x.arquetipo} className="pb-cenario" data-cenario={x.id} aria-labelledby={`pb-cenario-${x.id}`}>
            <h3 id={`pb-cenario-${x.id}`}>
              <span className="pb-cenario-rotulo">
                Cenário {x.id} · {x.arquetipo}
              </span>
              {x.nome && <span className="pb-cenario-nome">{x.nome}</span>}
            </h3>
            <h4>Narrativa</h4>
            <Paragrafos x={x.narrativa} linhas={5} />
            <h4>Sinais a observar</h4>
            <Lista l={x.sinais} linhas={3} />
            <h4>Implicações</h4>
            <Lista l={x.implicacoes} linhas={3} />
            <h4>Plausibilidade (em palavras)</h4>
            {ehPendente(x.plausibilidade) ? <CampoDoGrupo p={x.plausibilidade} /> : <p>{x.plausibilidade}</p>}
          </section>
        ))}
      </section>

      <section className="pb-secao" aria-labelledby="pb-implicacoes">
        <h2 id="pb-implicacoes">Implicações e recomendações</h2>
        <h3>Implicações</h3>
        <Lista l={b.implicacoes} linhas={4} />
        <h3>Recomendações</h3>
        <Lista l={b.recomendacoes} linhas={6} />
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
          <CampoDoGrupo p={{ pendente: true, dica: "a análise não trouxe fontes; liste as referências do grupo em ABNT" }} linhas={4} />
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
            <Lista l={b.anexo.metodos} />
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
        {b.anexo.validacao.map((v) => (
          <div key={v.pergunta} className="pb-validacao">
            <p className="pb-pergunta">{v.pergunta}</p>
            <CampoDoGrupo p={v.campo} linhas={4} />
          </div>
        ))}
      </section>
    </article>
  );
}

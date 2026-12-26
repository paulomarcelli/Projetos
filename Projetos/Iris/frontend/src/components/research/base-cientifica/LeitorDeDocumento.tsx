/**
 * O texto de um documento, uma página por vez. A barra das páginas acompanha a leitura (não há outra no fim do texto), e
 * quem chega por uma citação ou pela busca encontra o trecho já marcado. As linhas quebradas do PDF são juntadas só para
 * ler: o texto como saiu do arquivo e os dados da extração ficam em "Conferir a extração desta página".
 */
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { useDados } from "../../../hooks/useDados";
import { listarPaginas } from "../../../services/api";
import type { DocumentoDetalhe, PaginaDeTexto } from "../../../types/api";
import { cortarNoMeio, numero } from "../../../utils/formatadores";
import { rolarAte } from "../../../utils/movimento";
import { acharTrecho, paragrafos } from "../../../utils/paragrafos";
import { LinhasEsqueleto } from "../../common/Carregando";
import { ErroDeCarregamento } from "../../common/ErroDeCarregamento";
import { Copiar } from "./Copiar";

/** Quantas páginas vêm por pedido: passar de uma para a outra quase nunca espera o servidor. */
const JANELA = 20;

function Barra({ nome, atual, total, aoMudar }: { nome: string; atual: number; total: number; aoMudar: (n: number) => void }) {
  // enquanto a pessoa digita, o campo é dela; ao confirmar ou sair, volta a dizer a página aberta
  const [digitado, setDigitado] = useState<string | null>(null);
  const confirmar = () => {
    if (digitado) aoMudar(Number(digitado));
    setDigitado(null);
  };
  const seta = "grid size-11 shrink-0 place-items-center rounded-[10px] text-v3-texto hover:bg-v3-recuo disabled:text-v3-texto-3 disabled:opacity-45 disabled:hover:bg-transparent";
  return (
    <nav aria-label="Páginas do documento" className="bc-barra">
      <button type="button" className={seta} disabled={atual <= 1} onClick={() => aoMudar(atual - 1)} aria-label={`${nome} anterior`}>
        <ChevronLeft size={18} aria-hidden="true" />
      </button>
      <form
        className="flex items-center gap-2 v3-legenda text-v3-texto-2"
        onSubmit={(e) => {
          e.preventDefault();
          confirmar();
        }}
      >
        <label htmlFor="pagina-do-leitor">{nome}</label>
        <input
          id="pagina-do-leitor"
          inputMode="numeric"
          autoComplete="off"
          className="bc-numero"
          value={digitado ?? String(atual)}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setDigitado(e.target.value.replace(/\D/g, ""))}
          onBlur={confirmar}
        />
        <span>de {numero(total)}</span>
      </form>
      <button type="button" className={seta} disabled={atual >= total} onClick={() => aoMudar(atual + 1)} aria-label={`Próxima ${nome.toLowerCase()}`}>
        <ChevronRight size={18} aria-hidden="true" />
      </button>
    </nav>
  );
}

/** O texto como saiu do arquivo e de onde ele veio. O pedido só acontece quando a pessoa abre. */
function Extracao({ doc, pagina }: { doc: DocumentoDetalhe; pagina: PaginaDeTexto }) {
  const [aberto, setAberto] = useState(false);
  const n = pagina.page_number;
  const bruto = useDados(async () => (aberto ? (await listarPaginas(doc.id, { limit: 1, offset: n - 1, incluirBruto: true })).items[0] : null), [doc.id, n, aberto]);
  return (
    <details className="v3-expansivel mt-8 border-t border-v3-linha pt-3 print:hidden" onToggle={(e) => setAberto(e.currentTarget.open)}>
      <summary className="flex min-h-11 w-fit items-center gap-2 v3-legenda text-v3-texto-2 hover:text-v3-texto">
        Conferir a extração desta página
        <ChevronDown size={16} aria-hidden="true" className="v3-seta" />
      </summary>
      <div className="flex flex-col gap-3 pt-1 pb-2">
        <p className="m-0 v3-legenda text-v3-texto-2">Para ler, a Iris junta as linhas que o arquivo quebra no meio da frase. Abaixo, o texto como saiu do arquivo.</p>
        {bruto.tipo === "erro" ? (
          <ErroDeCarregamento erro={bruto.erro} aoTentarDeNovo={bruto.recarregar} />
        ) : bruto.dados ? (
          <pre className="bc-bruto">{bruto.dados.text_raw ?? bruto.dados.text}</pre>
        ) : (
          <LinhasEsqueleto linhas={3} />
        )}
        <p className="m-0 flex flex-wrap items-center gap-x-1 v3-legenda text-v3-texto-3">
          {numero(pagina.char_count)} caracteres, lidos com {pagina.extractor}, limpeza versão {pagina.normalization_version}.
          {pagina.text_sha256 && (
            <span className="inline-flex items-center gap-1">
              SHA-256 do texto: <code className="v3-dados">{cortarNoMeio(pagina.text_sha256, 17)}</code>
              <Copiar texto={pagina.text_sha256} oQue="o SHA-256 do texto" />
            </span>
          )}
        </p>
      </div>
    </details>
  );
}

function Texto({ pagina, trecho }: { pagina: PaginaDeTexto; trecho?: string }) {
  const partes = useMemo(() => {
    const lista = paragrafos(pagina.text);
    const marca = acharTrecho(lista, trecho);
    return lista.map((p, i) => ({ p, m: marca[i] }));
  }, [pagina.text, trecho]);
  const marcado = useRef<HTMLElement>(null);
  useEffect(() => rolarAte(marcado.current, { bloco: "center", suave: false }), [partes]);
  const primeiro = partes.findIndex((x) => x.m);
  return (
    <div className="bc-texto">
      {partes.map(({ p, m }, i) => (
        <p key={i}>
          {m ? (
            <>
              {p.slice(0, m[0])}
              <mark ref={i === primeiro ? marcado : undefined}>{p.slice(...m)}</mark>
              {p.slice(m[1])}
            </>
          ) : (
            p
          )}
        </p>
      ))}
    </div>
  );
}

export function LeitorDeDocumento({ doc }: { doc: DocumentoDetalhe }) {
  const [params, setParams] = useSearchParams();
  const total = doc.page_count ?? 0;
  const atual = Math.min(Math.max(1, Math.trunc(Number(params.get("p"))) || 1), Math.max(total, 1));
  // a citação do link de entrada (ROTAS.trechoDaFonte): voltar à página dela mostra a marca de novo
  const [citacao] = useState(() => ({ pagina: atual, trecho: params.get("trecho") ?? undefined }));
  const inicio = Math.floor((atual - 1) / JANELA) * JANELA;
  const folha = useRef<HTMLElement>(null);
  // EPUB, HTML e texto não têm página: o servidor divide em partes numeradas
  const nome = (doc.mime_type ?? "application/pdf") === "application/pdf" ? "Página" : "Parte";
  const paginas = useDados(() => listarPaginas(doc.id, { limit: JANELA, offset: inicio }), [doc.id, inicio]);

  const mudar = (n: number) => {
    const p = Math.min(Math.max(1, n), total);
    if (p === atual) return;
    const novo = new URLSearchParams(params);
    novo.set("p", String(p));
    if (p === citacao.pagina && citacao.trecho) novo.set("trecho", citacao.trecho);
    else novo.delete("trecho");
    setParams(novo, { replace: true, preventScrollReset: true });
    // a página nova começa do começo: só sobe quem já tinha descido
    if ((folha.current?.getBoundingClientRect().top ?? 0) < 0) rolarAte(folha.current, { suave: false });
  };

  // ← e → trocam de página (sem animação: ação de teclado).
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement | null)?.closest("input, textarea, select")) return;
      if (e.key === "ArrowLeft") mudar(atual - 1);
      if (e.key === "ArrowRight") mudar(atual + 1);
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  });

  const pagina = paginas.dados?.items.find((p) => p.page_number === atual);
  return (
    <article ref={folha} aria-label="Texto do documento" className="bc-folha">
      {total > 1 && <Barra nome={nome} atual={atual} total={total} aoMudar={mudar} />}
      <p className="sr-only" aria-live="polite">
        {nome} {atual} de {total}
      </p>
      {paginas.tipo === "erro" ? (
        <ErroDeCarregamento erro={paginas.erro} aoTentarDeNovo={paginas.recarregar} />
      ) : !pagina ? (
        <LinhasEsqueleto linhas={8} />
      ) : pagina.extraction_status === "error" ? (
        <p className="bc-vazia">Não deu para tirar o texto desta página. As outras não foram afetadas.</p>
      ) : !pagina.has_text ? (
        <p className="bc-vazia">Esta página não tem texto para ler. Pode ser só imagem, gráfico ou digitalização.</p>
      ) : (
        <>
          <Texto key={atual} pagina={pagina} trecho={atual === citacao.pagina ? citacao.trecho : undefined} />
          <Extracao key={`x${atual}`} doc={doc} pagina={pagina} />
        </>
      )}
    </article>
  );
}

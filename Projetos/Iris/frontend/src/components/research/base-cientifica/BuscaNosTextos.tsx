/**
 * Busca DENTRO dos textos do acervo e das notícias (GET /search: palavras + significado + reordenação). A busca da
 * página filtra a lista por título, autoria e ano a cada tecla; esta roda os modelos do servidor, então só vai quando a
 * pessoa pede. Cada trecho é literal e leva à página de onde saiu.
 */
import { ExternalLink, Loader2, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { ROTAS } from "../../../config/rotas";
import { buscarNosTextos, ErroApi } from "../../../services/api";
import type { BuscaNaBase, TrechoDaBase } from "../../../types/api";

type Estado = { tipo: "parado" } | { tipo: "buscando"; termo: string } | { tipo: "pronto"; termo: string; busca: BuscaNaBase } | { tipo: "erro"; termo: string; mensagem: string };

function Trecho({ t }: { t: TrechoDaBase }) {
  const externo = t.tipo === "noticia";
  const origem = [externo ? t.veiculo : null, t.pagina ? `página ${t.pagina}` : null].filter(Boolean).join(" · ");
  const classe = "v3-link v3-corpo font-medium [overflow-wrap:anywhere]";
  return (
    <li className="flex flex-col gap-1.5 border-t border-v3-linha py-4">
      {!externo ? (
        <Link to={`${ROTAS.fonte(t.fonte_id)}${t.pagina ? `?p=${t.pagina}` : ""}`} className={classe}>
          {t.titulo}
        </Link>
      ) : t.url && /^https?:\/\//i.test(t.url) ? (
        <a href={t.url} target="_blank" rel="noopener noreferrer" className={classe}>
          {t.titulo} <ExternalLink size={14} aria-hidden="true" className="inline" />
          <span className="sr-only"> (abre em nova aba)</span>
        </a>
      ) : (
        <span className="v3-corpo font-medium text-v3-texto">{t.titulo}</span>
      )}
      {origem && <span className="v3-legenda text-v3-texto-3">{origem}</span>}
      <blockquote className="m-0 line-clamp-4 border-l-2 border-v3-linha-forte pl-3 v3-corpo text-v3-texto-2">{t.texto}</blockquote>
    </li>
  );
}

export function BuscaNosTextos({ consulta }: { consulta: string }) {
  const termo = consulta.trim();
  const [estado, setEstado] = useState<Estado>({ tipo: "parado" });
  const pedido = useRef<AbortController | null>(null);
  useEffect(() => () => pedido.current?.abort(), []);

  const buscar = async () => {
    pedido.current?.abort();
    const controle = new AbortController();
    pedido.current = controle;
    setEstado({ tipo: "buscando", termo });
    try {
      const busca = await buscarNosTextos(termo, controle.signal);
      if (!controle.signal.aborted) setEstado({ tipo: "pronto", termo, busca });
    } catch (e) {
      if (!controle.signal.aborted) setEstado({ tipo: "erro", termo, mensagem: e instanceof ErroApi ? e.message : "A busca não pôde ser concluída." });
    }
  };

  const mostrado = estado.tipo !== "parado" && estado.termo === termo ? estado : null;
  const valido = termo.length >= 2 && termo.length <= 300;
  return (
    <section aria-labelledby="titulo-trechos" className="mt-8 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id="titulo-trechos" className="m-0 v3-subtitulo text-v3-texto">
            Dentro dos textos
          </h2>
          <p className="m-0 v3-legenda text-v3-texto-2">{valido ? `Procura “${termo}” nas páginas dos documentos e nas notícias.` : "Escreva no campo acima o que procurar nas páginas dos documentos e nas notícias."}</p>
        </div>
        <button type="button" className="v3-botao v3-botao-secundario v3-botao-pequeno" disabled={!valido || mostrado?.tipo === "buscando"} onClick={() => void buscar()}>
          {mostrado?.tipo === "buscando" ? <Loader2 size={16} className="v3-gira" aria-hidden="true" /> : <Search size={16} aria-hidden="true" />}
          {mostrado?.tipo === "buscando" ? "Buscando" : "Buscar nos textos"}
        </button>
      </div>
      <div aria-live="polite">
        {mostrado?.tipo === "erro" && <p className="m-0 v3-legenda text-v3-erro">{mostrado.mensagem}</p>}
        {mostrado?.tipo === "pronto" &&
          (mostrado.busca.itens.length ? (
            <>
              <p className="m-0 mb-3 v3-legenda text-v3-texto-3">
                {mostrado.busca.itens.length === 1 ? "1 trecho" : `${mostrado.busca.itens.length} trechos`} de {mostrado.busca.fontes_distintas === 1 ? "1 fonte" : `${mostrado.busca.fontes_distintas} fontes`}
                {mostrado.busca.evidencia_suficiente ? "." : ". A base tem pouco sobre este assunto."}
              </p>
              <ul className="m-0 list-none p-0">
                {mostrado.busca.itens.map((t) => (
                  <Trecho key={t.chunk_id} t={t} />
                ))}
              </ul>
            </>
          ) : (
            <p className="m-0 v3-legenda text-v3-texto-2">Nenhum trecho da base fala disso.</p>
          ))}
      </div>
    </section>
  );
}

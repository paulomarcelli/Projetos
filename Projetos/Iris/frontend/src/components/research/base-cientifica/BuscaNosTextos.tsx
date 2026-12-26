/**
 * Os trechos DENTRO dos textos do acervo e das notícias (GET /search) para o que está no campo da Base. A lista filtra
 * título, autoria e ano a cada tecla; esta parte pergunta ao servidor, então espera a pessoa parar de escrever e desiste
 * do pedido anterior. Cada trecho é literal e leva à página de onde saiu, já marcado no texto.
 */
import { ExternalLink, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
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
        <Link to={ROTAS.trechoDaFonte(t.fonte_id, t.pagina, t.texto)} className={classe}>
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

/** Sem escrever por este tempo, a busca vai. */
export const ESPERA_DA_BUSCA_MS = 600;

export function BuscaNosTextos({ consulta }: { consulta: string }) {
  const termo = consulta.trim();
  const valido = termo.length >= 3 && termo.length <= 300;
  const [estado, setEstado] = useState<Estado>({ tipo: "parado" });
  const [rodada, setRodada] = useState(0);
  useEffect(() => {
    if (!valido) return;
    const controle = new AbortController();
    const relogio = setTimeout(async () => {
      setEstado({ tipo: "buscando", termo });
      try {
        const busca = await buscarNosTextos(termo, controle.signal);
        if (!controle.signal.aborted) setEstado({ tipo: "pronto", termo, busca });
      } catch (e) {
        if (!controle.signal.aborted) setEstado({ tipo: "erro", termo, mensagem: e instanceof ErroApi ? e.message : "A busca não pôde ser concluída." });
      }
    }, ESPERA_DA_BUSCA_MS);
    return () => {
      clearTimeout(relogio);
      controle.abort();
    };
  }, [termo, valido, rodada]);

  // sem termo, a seção não existe: não há o que procurar
  if (!valido) return null;
  // o resultado de outro termo não aparece como se fosse deste
  const mostrado = estado.tipo !== "parado" && estado.termo === termo ? estado : null;
  const esperando = !mostrado || mostrado.tipo === "buscando";
  return (
    <section aria-labelledby="titulo-trechos" aria-busy={esperando} className="mt-8 flex flex-col gap-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 id="titulo-trechos" className="m-0 v3-subtitulo text-v3-texto">
          Dentro dos textos
        </h2>
        <p className="m-0 v3-legenda text-v3-texto-2 [overflow-wrap:anywhere]">“{termo}” nas páginas dos documentos e nas notícias. Os filtros não valem aqui.</p>
      </div>
      <div aria-live="polite">
        {esperando && (
          <p className="m-0 flex items-center gap-2 v3-legenda text-v3-texto-2">
            <Loader2 size={16} className="v3-gira" aria-hidden="true" />
            Procurando nos textos…
          </p>
        )}
        {mostrado?.tipo === "erro" && (
          <p className="m-0 v3-legenda text-v3-erro">
            {mostrado.mensagem}{" "}
            <button type="button" className="v3-link" onClick={() => setRodada((n) => n + 1)}>
              Tentar de novo
            </button>
          </p>
        )}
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

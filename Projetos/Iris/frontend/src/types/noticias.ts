/** Tipos das notícias sob demanda (espelham `PedidoDeContexto` e `ContextoDeNoticias` em `backend/api/routes_news.py`). */

export interface NoticiaDoTema {
  titulo: string;
  veiculo: string;
  url: string;
  publicada_em: string | null;
  idioma: string | null;
  origem: "gdelt" | "rss";
  /** Trecho curto (até ~1.500 caracteres); o texto integral fica no veículo, pelo link. */
  trecho: string | null;
  origem_do_trecho: "feed" | "trafilatura" | null;
  /** Quanto do tema aparece no título e no resumo (maior = mais aderente). */
  aderencia: number;
}

export interface ContextoDeNoticias {
  entidades: string[];
  palavras: string[];
  /** Consulta enviada à GDELT; `null` quando o tema não deu termos para buscar. */
  consulta: string | null;
  noticias: NoticiaDoTema[];
  /** Fontes que falharam (ex.: "gdelt: GDELT indisponível"); as outras seguraram a busca. */
  falhas_de_fonte: string[];
  buscado_em: string;
  do_cache: boolean;
}

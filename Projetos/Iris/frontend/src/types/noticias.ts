/** Tipos da API de notícias (espelham `backend/api/routes_news.py`). */

export type EtapaStatus = "pending" | "done" | "failed" | "skipped";

export interface Noticia {
  id: string;
  titulo: string;
  veiculo: string;
  url: string;
  publicada_em: string | null;
  coletada_em: string;
  idioma: string | null;
  origem: "gdelt" | "rss";
  trecho: string | null;
  indexacao: EtapaStatus;
  grafo: EtapaStatus;
}

export interface ListaDeNoticias {
  itens: Noticia[];
  total: number;
}

export interface TrechoEncontrado {
  chunk_id: number;
  article_id: string;
  texto: string;
  titulo: string;
  veiculo: string;
  url: string;
  publicada_em: string | null;
  pontuacao: number;
  buscas: string[];
}

export interface ResultadoDaBusca {
  modo: "hibrida" | "lexical";
  itens: TrechoEncontrado[];
}

export interface FonteDaResposta {
  numero: number;
  article_id: string;
  titulo: string;
  veiculo: string;
  url: string;
  publicada_em: string | null;
}

export interface RespostaComFontes {
  resposta: string;
  fontes: FonteDaResposta[];
  citadas: number[];
  relacoes: { origem: string; tipo: string; destino: string; evidencia: string; url: string }[];
  entidades: string[];
  citacoes_invalidas_removidas: number;
  modo_da_busca: "hibrida" | "lexical";
}

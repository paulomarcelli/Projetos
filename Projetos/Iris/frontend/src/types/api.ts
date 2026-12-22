/** Tipos da API do Projeto Iris. Espelham `app/documents/schemas.py`; saúde e documentos são o que o backend tem hoje. */

export type StatusDocumento = "pending" | "processing" | "completed" | "failed";
export type StatusPagina = "ok" | "empty" | "error";

export interface DocumentoResumo {
  id: string;
  status: StatusDocumento;
  original_filename: string;
  size_bytes: number;
  sha256: string;
  page_count: number | null;
  text_extractable: boolean | null;
  title: string | null;
  authors: string[] | null;
  publication_year: number | null;
  language: string | null;
  created_at: string;
  processed_at: string | null;
  mime_type?: string;
  item_type?: string | null;
  origin?: string | null;
  license?: "dominio_publico" | "documento_oficial" | "licenca_aberta" | "nao_sei" | null;
  license_name?: string | null;
  /** "quarentena": licença a confirmar; fora da busca até um administrador aprovar. */
  review_status?: "aprovado" | "quarentena";
  event_date?: string | null;
  publication_date?: string | null;
}

export interface DocumentoDetalhe extends DocumentoResumo {
  mime_type: string;
  journal: string | null;
  publisher: string | null;
  institution: string | null;
  doi: string | null;
  source_url: string | null;
  metadata_sources: Record<string, string>;
  pdf_metadata: Record<string, string> | null;
  warnings: string[];
  error: { code: string; message: string | null } | null;
  updated_at: string;
}

export interface RespostaUpload extends DocumentoDetalhe {
  duplicate: boolean;
}

export interface Paginado<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface PaginaDeTexto {
  page_number: number;
  text: string;
  text_raw: string | null;
  char_count: number;
  has_text: boolean;
  extraction_status: StatusPagina;
  extraction_error: string | null;
  text_sha256: string | null;
  extractor: string;
  normalization_version: string;
  extracted_at: string;
}

export interface Prontidao {
  status: "ready" | "not_ready";
  checks: Record<string, string>;
  optional?: Record<string, string>;
}

export interface MetadadosUpload {
  title?: string;
  authors?: string;
  publication_year?: string;
  journal?: string;
  publisher?: string;
  institution?: string;
  doi?: string;
  source_url?: string;
  language?: string;
  /** Acervo (Fase 7): origem e licença são obrigatórias no servidor. */
  origin?: string;
  license?: string;
  license_name?: string;
  item_type?: string;
  event_date?: string;
  publication_date?: string;
}

export interface ResumoDaBase {
  total: number;
  porStatus: Record<StatusDocumento, number>;
  /** Até 100 documentos mais recentes, para os cálculos que precisam dos itens. */
  amostra: DocumentoResumo[];
  amostraCompleta: boolean;
}

/** Um trecho literal da base (`GET /search`); só os campos que a interface usa. */
export interface TrechoDaBase {
  chunk_id: number;
  fonte_id: string;
  tipo: string;
  texto: string;
  titulo: string;
  veiculo: string;
  url: string | null;
  pagina: number | null;
}

export interface BuscaNaBase {
  evidencia_suficiente: boolean;
  fontes_distintas: number;
  itens: TrechoDaBase[];
}

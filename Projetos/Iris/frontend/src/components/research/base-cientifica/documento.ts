/** Os nomes e a situação de um documento do acervo, iguais no envio, nas listas e na página do documento. */
import type { DocumentoResumo } from "../../../types/api";

/** Só entra no acervo o que não depende de direito autoral. "Não sei" fica em quarentena. */
export const LICENCAS: Record<NonNullable<DocumentoResumo["license"]>, string> = {
  dominio_publico: "Domínio público",
  documento_oficial: "Documento oficial (governo ou organização internacional)",
  licenca_aberta: "Licença aberta",
  nao_sei: "Não sei",
};

export const TIPOS: Record<string, string> = {
  documento_oficial: "Documento oficial",
  tratado: "Tratado",
  discurso: "Discurso",
  relatorio: "Relatório",
  artigo: "Artigo",
  livro: "Livro",
  historia: "História",
  depoimento: "Depoimento",
  transcricao: "Transcrição",
  arquivo_de_jornal: "Arquivo de jornal",
  outro: "Outro",
};

export type Situacao = { tom: "espera" | "atencao" | "erro"; texto: string };

/**
 * O que impede a Iris de ler e citar o documento; `null` quando ela consegue, que é o esperado e por isso não aparece.
 * Um PDF escaneado termina o processamento sem texto, e um em quarentena fica fora da busca: nenhum dos dois está pronto.
 */
export function situacaoDoDocumento(d: Pick<DocumentoResumo, "status" | "text_extractable" | "review_status">): Situacao | null {
  if (d.status === "failed") return { tom: "erro", texto: "O processamento falhou" };
  if (d.status === "processing") return { tom: "espera", texto: "Processando" };
  if (d.status === "pending") return { tom: "espera", texto: "Na fila para processar" };
  if (d.text_extractable === false) return { tom: "atencao", texto: "Sem texto para ler, provavelmente escaneado" };
  if (d.review_status === "quarentena") return { tom: "atencao", texto: "Em quarentena até a licença ser confirmada" };
  return null;
}

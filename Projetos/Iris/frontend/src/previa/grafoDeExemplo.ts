/**
 * EXEMPLO para a prévia: o que GET /graph/countries devolveria para a investigação de exemplo (exemplo-flavio-2026).
 * O backend não está hospedado, então a prévia monta a resposta a partir do PRÓPRIO exemplo, sem fato novo:
 *
 * - entram só as relações entre dois países que têm fonte no exemplo (a rota só devolve afirmações com fonte);
 * - tipo, texto e fontes (trecho, veículo, data) são os do exemplo;
 * - confiança segue a regra do backend (alta com duas fontes e algum fato; moderada com uma);
 * - INTENSIDADE É ILUSTRATIVA: no backend, ela vem do extrator. Aqui foi lida do fato que a fonte cita (abaixo), e a
 *   tela marca os dados como exemplo.
 *
 * Nunca entra no build normal: só é importado quando `import.meta.env.MODE === "previa"`.
 */
import type { ResultadoDeInvestigacao } from "../types/investigacao";
import type { Ordinal, RelacaoEntrePaises } from "../types/grafo";
import {
  confiancaPelasFontes,
  direcaoDoTipo,
  fontesDasEvidencias,
} from "../components/relations/motor/dados";

/** Intensidade ilustrativa, com o motivo tirado da fonte de cada relação. */
const INTENSIDADE: Record<string, Ordinal> = {
  "r-br-eua": "alta", // sobretaxas de até 37,5% em vigor, sem acordo
  "r-br-china": "alta", // 27,2% da corrente de comércio do Brasil
  "r-arg-eua": "moderada", // adesão ao Escudo das Américas, sem presença militar descrita
  "r-eua-venezuela": "alta", // captura de Maduro pelos EUA
  "r-br-venezuela": "moderada", // fronteira fechada, sem confronto
};

export function relacoesDeHojeDoExemplo(
  r: ResultadoDeInvestigacao,
): RelacaoEntrePaises[] {
  const iso = new Map(
    r.atores
      .filter((a) => a.tipo === "estado" && a.iso)
      .map((a) => [a.id, a.iso!]),
  );
  const out: RelacaoEntrePaises[] = [];
  for (const rel of r.relacoes) {
    const o = iso.get(rel.de);
    const d = iso.get(rel.para);
    const evs = rel.presente?.evidencias ?? [];
    if (!o || !d || !rel.presente || !evs.length) continue;
    const fontes = fontesDasEvidencias(r, evs);
    if (!fontes.length) continue;
    const temFato =
      evs.some((e) => r.evidencias.find((x) => x.id === e)?.tipo === "fato") ||
      rel.presente.tipo === "fato";
    out.push({
      origem: o,
      destino: d,
      tipo: rel.tipo,
      intensidade: INTENSIDADE[rel.id] ?? "moderada",
      direcao: direcaoDoTipo(rel.tipo),
      confianca: confiancaPelasFontes(fontes.length, temFato),
      evidencias: evs,
      cenario: "presente",
      descricao: rel.presente.texto,
      fontes,
    });
  }
  return out;
}

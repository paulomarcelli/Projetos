/**
 * "Minhas investigações": a lista pessoal do menu lateral e da página /app/investigacoes.
 *
 * Fontes reais, nesta ordem de existência:
 * - análises guardadas na conta (../analisesDaConta.ts), que aparecem em qualquer aparelho. Na PRÉVIA, o exemplo
 *   ilustrativo entra no lugar delas, carregado sob demanda (não vai para o build normal);
 * - conversas com a Iris, neste navegador (components/analysis/conversa/historico.ts);
 * - rascunhos: perguntas salvas neste navegador (hooks/useArmazenamentoLocal.ts).
 * Cada item tem só o necessário para reconhecer e abrir: título (a pergunta), data e destino.
 */
import { useEffect, useMemo, useState } from "react";
import { cenarioDeReferencia } from "../../../analysis/v3/prospectiva";
import { useRascunhos, type Rascunho } from "../../../../hooks/useArmazenamentoLocal";
import { ROTAS } from "../../../../config/rotas";
import { anoDoHorizonte, useConversas } from "../../../analysis/conversa/historico";
import { soNaConta, useAnalisesDaConta } from "../analisesDaConta";

export interface ItemInvestigacao {
  id: string;
  titulo: string;
  /** ISO 8601 (data da última atualização). */
  data: string;
  tipo: "resultado" | "conversa" | "rascunho";
  para: string;
  /** Eixo prospectivo (v3): ano-limite do horizonte, quando a investigação tem. */
  horizonte?: number;
  /** Os futuros da análise (o de referência primeiro), quando ela já tem cenários. */
  futuros?: { id: "A" | "B" | "C"; nome: string; referencia: boolean }[];
  fontes?: number;
  /** Conversa com pergunta ainda em processamento. */
  emAndamento?: boolean;
  /** A análise guardada na conta: excluir o item a apaga no servidor. */
  analiseDaConta?: string;
}

/** O ano do rascunho; sem horizonte escolhido, o valor guardado é só o padrão e não aparece. */
const anoDoRascunho = (x: Rascunho) => x.ano ?? (x.horizonteDefinido === false ? undefined : new Date(x.criadoEm).getFullYear() + x.horizonte);

// Condição escrita aqui (e não via PREVIA) para o build normal descartar o exemplo.
const carregarExemplo = import.meta.env.MODE === "previa" ? () => import("../../../../previa/investigacao-exemplo") : null;

export function useMinhasInvestigacoes(): ItemInvestigacao[] {
  const { rascunhos } = useRascunhos();
  const conversas = useConversas();
  const { itens: daConta } = useAnalisesDaConta();
  const [processadas, setProcessadas] = useState<ItemInvestigacao[]>([]);

  useEffect(() => {
    if (!carregarExemplo) return;
    let vivo = true;
    carregarExemplo().then(({ INVESTIGACAO_EXEMPLO: r }) => {
      // Referência = o tendencial marcado pelo dado (§6, 04/12/2026); sem marca, nenhum é referência.
      const ref = cenarioDeReferencia(r);
      const futuros = [...(ref ? [ref] : []), ...r.cenarios.filter((c) => c !== ref)].map((c) => ({ id: c.id, nome: c.nome, referencia: c === ref }));
      if (vivo)
        setProcessadas([
          { id: r.id, titulo: r.pergunta, data: r.atualizadoEm, tipo: "resultado", para: ROTAS.investigacao(r.id), horizonte: r.horizonte.fim, futuros, fontes: r.fontes.length },
        ]);
    });
    return () => {
      vivo = false;
    };
  }, []);

  return useMemo(
    () =>
      [
        ...processadas,
        ...soNaConta(daConta, conversas).map(
          (x): ItemInvestigacao => ({
            id: x.id,
            titulo: x.pergunta,
            data: x.concluida_em ?? x.criada_em,
            tipo: "resultado",
            para: ROTAS.investigacao(x.id),
            horizonte: x.horizonte_fim ?? undefined,
            emAndamento: x.estado === "gerando",
            // enquanto gera, o servidor recusa apagar
            analiseDaConta: x.estado === "gerando" ? undefined : x.id,
          }),
        ),
        // o chat lateral de uma análise pertence a ela: não vira uma investigação própria
        ...conversas
          .filter((c) => c.canal !== "analise")
          .map(
            (c): ItemInvestigacao => ({
              id: c.id,
              titulo: c.titulo,
              data: c.atualizadaEm,
              tipo: "conversa",
              para: ROTAS.conversa(c.id),
              horizonte: anoDoHorizonte(c),
              emAndamento: c.turnos.at(-1)?.resposta.tipo === "processando",
              analiseDaConta: daConta.some((x) => x.id === c.investigacaoId && x.estado !== "gerando") ? c.investigacaoId : undefined,
            }),
          ),
        ...rascunhos.map((x): ItemInvestigacao => ({ id: x.id, titulo: x.pergunta, data: x.atualizadoEm, tipo: "rascunho", para: ROTAS.rascunho(x.id), horizonte: anoDoRascunho(x) })),
      ].sort((a, b) => b.data.localeCompare(a.data)),
    [processadas, daConta, conversas, rascunhos],
  );
}

const MESMO_ANO = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });
const OUTRO_ANO = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric" });

/** "27 de out." no ano corrente; "27 de out. de 2025" nos outros. */
export function dataCurta(iso: string) {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return (d.getFullYear() === new Date().getFullYear() ? MESMO_ANO : OUTRO_ANO).format(d);
}

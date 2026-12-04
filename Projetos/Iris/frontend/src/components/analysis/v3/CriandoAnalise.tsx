/**
 * "Criando a análise": a conversa entre "Gerar análise prospectiva" e a análise pronta (na coluna do desktop, na aba
 * Conversa do celular e no modo página). Usa o ThinkingPromptInput (21st.dev, components/ui) com o conteúdo da Iris:
 * - a pergunta vira o balão;
 * - o "pensando" mostra as etapas do método já feitas e a em andamento, vindas do motor (nunca porcentagem);
 * - o tempo conta desde que a tela abriu; o botão de parar interrompe a análise (o que já foi feito não se perde);
 * - sem o botão "Think": na Iris toda análise passa pelo método inteiro.
 * Quando a análise fica pronta, a conversa volta ao formato normal, com o resultado e as perguntas seguintes.
 */
import { useEffect, useState } from "react";
import { PREVIA } from "../../../config/env";
import type { Etapa } from "../../../types/conversa";
import { ThinkingPromptInput, type ThinkingLabels, type ThinkingStep } from "../../ui/thinking-prompt-input";
import { etapasDoProgresso } from "./progresso";

export const ROTULOS_DA_IRIS: Partial<ThinkingLabels> = {
  thinking: "Criando a análise pelo método",
  thoughtFor: (s) => `Análise criada em ${s}s`,
  conversation: "Criação da análise",
  response: "Resposta da Iris",
  complete: "Feita",
  inProgress: "Em andamento",
  stop: "Interromper a análise",
  send: "Enviar pergunta",
  announceThinking: "Criando a análise.",
};

/** Só as etapas que já começaram: as feitas e a em andamento, cada uma com o que achou ou está fazendo. */
export function passosDaCriacao(etapas: Etapa[]): ThinkingStep[] {
  return etapasDoProgresso(etapas, null, false)
    .filter((x) => x.estado === "feita" || x.estado === "andamento")
    .map((x) => ({ id: x.titulo, text: `${x.titulo}: ${x.achado}`, status: x.estado === "feita" ? "complete" : "active" }));
}

/** `texto` vem da conversa: o que a pessoa digita enquanto a análise é criada continua no campo quando ela fica pronta. */
export function CriandoAnalise({ pergunta, etapas, aoInterromper, texto, aoMudarTexto }: { pergunta: string; etapas: Etapa[]; aoInterromper: () => void; texto?: string; aoMudarTexto?: (v: string) => void }) {
  const [inicio] = useState(() => Date.now());
  const [segundos, setSegundos] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setSegundos(Math.round((Date.now() - inicio) / 1000)), 1000);
    return () => window.clearInterval(t);
  }, [inicio]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ThinkingPromptInput
        className="max-w-none flex-1"
        status="thinking"
        prompt={pergunta}
        steps={passosDaCriacao(etapas)}
        elapsedSeconds={segundos}
        onStop={aoInterromper}
        value={texto}
        onValueChange={aoMudarTexto}
        showThinkToggle={false}
        labels={ROTULOS_DA_IRIS}
        placeholder="Pergunte sobre um futuro…"
        followUpPlaceholder="Assim que a análise ficar pronta, pergunte sobre ela…"
      />
      {PREVIA && <p className="m-0 mt-2 text-center v3-legenda text-v3-texto-3">Demonstração: na prévia, o progresso é encenado com o exemplo, sem motor.</p>}
    </div>
  );
}

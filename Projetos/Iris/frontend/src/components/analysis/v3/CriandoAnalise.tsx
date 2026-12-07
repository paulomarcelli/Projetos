/**
 * "Criando a análise": a conversa entre "Gerar análise prospectiva" e a análise pronta (na coluna do desktop, na aba
 * Conversa do celular e no modo página). Código próprio (07/12/2026; substitui o componente copiado do 21st.dev, sem
 * autor nem licença), montado com as peças da Iris:
 * - a pergunta vira o balão da pessoa;
 * - a pílula "Criando a análise pelo método" (progresso.tsx) mostra as etapas do método vindas do motor, nunca
 *   porcentagem;
 * - o tempo conta desde que a tela abriu; "Interromper a análise" para o trabalho (o que já foi feito não se perde);
 * - a caixa de pergunta (CaixaDePergunta) guarda o que a pessoa digita enquanto espera; só envia com a análise pronta.
 * Quando a análise fica pronta, a conversa volta ao formato normal, com o resultado e as perguntas seguintes.
 */
import { Square } from "lucide-react";
import { useEffect, useState } from "react";
import { PREVIA } from "../../../config/env";
import type { Etapa } from "../../../types/conversa";
import { CaixaDePergunta } from "../../v3/CaixaDePergunta";
import { TEXTO_AVISO_DE_IA } from "./avisoDeIA";
import { etapasDoProgresso, PilulaPensando } from "./progresso";

export type PassoDaCriacao = { id: string; text: string; status: "active" | "complete" };

/** Só as etapas que já começaram: as feitas e a em andamento, cada uma com o que achou ou está fazendo. */
export function passosDaCriacao(etapas: Etapa[]): PassoDaCriacao[] {
  return etapasDoProgresso(etapas, null, false)
    .filter((x) => x.estado === "feita" || x.estado === "andamento")
    .map((x) => ({ id: x.titulo, text: `${x.titulo}: ${x.achado}`, status: x.estado === "feita" ? "complete" : "active" }));
}

/** `texto` vem da conversa: o que a pessoa digita enquanto a análise é criada continua no campo quando ela fica pronta. */
export function CriandoAnalise({ pergunta, etapas, aoInterromper, texto, aoMudarTexto }: { pergunta: string; etapas: Etapa[]; aoInterromper: () => void; texto?: string; aoMudarTexto?: (v: string) => void }) {
  const [inicio] = useState(() => Date.now());
  const [segundos, setSegundos] = useState(0);
  const [local, setLocal] = useState("");
  useEffect(() => {
    const t = window.setInterval(() => setSegundos(Math.round((Date.now() - inicio) / 1000)), 1000);
    return () => window.clearInterval(t);
  }, [inicio]);
  const valor = texto ?? local;
  const mudar = aoMudarTexto ?? setLocal;

  return (
    <section aria-label="Criação da análise" className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto py-2">
        <p className="m-0 ml-auto max-w-[min(480px,85%)] rounded-[20px] rounded-br-[6px] bg-v3-recuo px-4 py-3 v3-corpo text-v3-texto [overflow-wrap:anywhere]">{pergunta}</p>
        <div className="flex flex-col gap-3">
          <PilulaPensando itens={etapasDoProgresso(etapas, null, false)} rotulo="Criando a análise pelo método" />
          <div className="flex flex-wrap items-center gap-3">
            <span className="v3-dados text-v3-texto-3">
              {segundos} s<span className="sr-only"> desde o início</span>
            </span>
            <button type="button" onClick={aoInterromper} className="v3-botao v3-botao-secundario v3-botao-pequeno">
              <Square size={14} aria-hidden="true" />
              Interromper a análise
            </button>
          </div>
        </div>
      </div>
      <CaixaDePergunta valor={valor} aoMudar={mudar} aoEnviar={() => {}} rotulo="Mensagem para a Iris" placeholder="Assim que a análise ficar pronta, pergunte sobre ela…" ocupado />
      <p className="-mt-2 m-0 text-center v3-legenda text-v3-texto-3">{TEXTO_AVISO_DE_IA}</p>
      {PREVIA && <p className="m-0 text-center v3-legenda text-v3-texto-3">Demonstração: na prévia, o progresso é encenado com o exemplo, sem motor.</p>}
    </section>
  );
}

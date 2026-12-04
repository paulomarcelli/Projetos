/**
 * Painel lateral animado (folha que vem da borda): "Como esta análise foi feita" e o menu do celular.
 *
 * Origem: Dialog do Animate UI para Radix UI (`@animate-ui/react/primitives/radix-ui/dialog`, animate-ui.com, licença
 * MIT + Commons Clause), receita "sheet" da skill oficial `animate-ui`. Com `data-side` o conteúdo desliza da borda pelo
 * próprio tamanho enquanto aparece (`transition.sheet`, 0,4 s em `ease.soft`) e SAI acelerando pela mesma borda
 * (`transition.dismiss`); o véu entra e sai como o de um modal. O Radix cuida do resto: foco preso no painel, Esc e
 * toque no véu fecham, o foco volta ao botão que abriu, a página atrás fica inerte para o leitor de tela.
 *
 * Este arquivo é carregado sob demanda (painel-lateral-preguicoso.tsx): o Motion e o Radix só baixam depois da página
 * pronta, fora do pacote principal da plataforma.
 *
 * Movimento reduzido: o painel aparece e some no lugar (só opacidade). Vale o sistema e a preferência "Reduzir sempre"
 * das Configurações (repassada ao Animate UI pelo AnimateUIProvider).
 */
import { AnimateUIProvider } from "@animate-ui/react/provider";
import * as Dialog from "@animate-ui/react/primitives/radix-ui/dialog";
import { useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { usePreferencias } from "../../store/preferencias";

export interface PropsDoPainelLateral {
  aberto: boolean;
  aoFechar: () => void;
  /** Borda de onde o painel vem. */
  lado: "left" | "right";
  /** Nome acessível (quando não há título visível) ou id do título visível. */
  rotulo?: string;
  rotuloPor?: string;
  className?: string;
  /** Classes do véu (ex.: `lg:hidden` para o menu, que só existe abaixo de 1024 px). */
  classeDoVeu?: string;
  style?: CSSProperties;
  /** Chamado quando o foco ia voltar ao botão que abriu; `preventDefault()` deixa o foco onde a página o pôs. */
  aoDevolverFoco?: (e: Event) => void;
  children: ReactNode;
}

export default function PainelLateralAnimado({ aberto, aoFechar, lado, rotulo, rotuloPor, className, classeDoVeu, style, aoDevolverFoco, children }: PropsDoPainelLateral) {
  const { movimento } = usePreferencias();
  // O botão que abriu. O Radix só devolve o foco a um Dialog.Trigger; aqui quem abre são botões da página, então o
  // painel guarda quem tinha o foco no instante em que `aberto` vira true (antes de o Radix mover o foco para dentro).
  const origem = useRef<HTMLElement | null>(null);
  const estavaAberto = useRef(false);
  if (aberto && !estavaAberto.current && typeof document !== "undefined") origem.current = document.activeElement as HTMLElement | null;
  estavaAberto.current = aberto;
  // O portal vai para dentro da moldura .iris-v3: os tokens v3 (cores, raios, sombras) só valem lá dentro.
  const moldura = typeof document !== "undefined" ? document.querySelector<HTMLElement>(".iris-v3") : null;
  return (
    <AnimateUIProvider reducedMotion={movimento === "reduzido" ? "always" : "user"}>
      <Dialog.Root open={aberto} onOpenChange={(v) => !v && aoFechar()}>
        <Dialog.Portal container={moldura ?? undefined}>
          <Dialog.Overlay className={cn("fixed inset-0 z-50 bg-v3-veu print:hidden", classeDoVeu)} />
          <Dialog.Content
            data-side={lado}
            aria-label={rotuloPor ? undefined : rotulo}
            aria-labelledby={rotuloPor}
            aria-describedby={undefined}
            onOpenAutoFocus={(e) => {
              // quem marcou um controle com data-foco-inicial escolhe onde o foco começa
              const alvo = (e.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>("[data-foco-inicial]");
              if (alvo) {
                e.preventDefault();
                alvo.focus({ preventScroll: true });
              }
            }}
            onCloseAutoFocus={(e) => {
              aoDevolverFoco?.(e);
              if (e.defaultPrevented) return;
              e.preventDefault();
              const alvo = origem.current;
              if (alvo && document.contains(alvo)) alvo.focus({ preventScroll: true });
            }}
            className={cn("fixed inset-y-0 z-50 outline-none print:hidden", lado === "left" ? "left-0" : "right-0", className)}
            style={style}
          >
            {children}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </AnimateUIProvider>
  );
}

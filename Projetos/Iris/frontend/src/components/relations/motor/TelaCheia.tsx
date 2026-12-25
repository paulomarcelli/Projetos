/**
 * O mapa em tela cheia: uma janela por cima de tudo (Radix Dialog: foco preso, Esc fecha, a página atrás para de rolar
 * e fica inerte). O portal entra na moldura .iris-v3, onde os tokens valem.
 */
import { Dialog } from "radix-ui";
import { useEffect, useState, type ReactNode } from "react";

export function TelaCheia({ titulo, aoFechar, aoEsc, children }: { titulo: string; aoFechar: () => void; /** Com algo selecionado, o primeiro Esc só desfaz a seleção. */ aoEsc?: () => void; children: ReactNode }) {
  const [moldura, setMoldura] = useState<HTMLElement | null>(null);
  useEffect(() => setMoldura(document.querySelector<HTMLElement>(".iris-v3") ?? document.body), []);
  if (!moldura) return null;
  return (
    <Dialog.Root open onOpenChange={(v) => !v && aoFechar()}>
      <Dialog.Portal container={moldura}>
        <Dialog.Content
          aria-describedby={undefined}
          className="mapa-rel mapa-rel-cheio"
          onEscapeKeyDown={(e) => {
            if (!aoEsc) return;
            e.preventDefault();
            aoEsc();
          }}
        >
          <Dialog.Title className="sr-only">{titulo}</Dialog.Title>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

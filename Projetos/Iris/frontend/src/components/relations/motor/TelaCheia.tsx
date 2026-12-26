/**
 * O mapa em tela cheia: uma janela por cima de tudo (Radix Dialog: foco preso, Esc fecha, a página atrás para de rolar
 * e fica inerte).
 */
import { Dialog } from "radix-ui";
import type { ReactNode } from "react";

export function TelaCheia({ titulo, aoFechar, aoEsc, children }: { titulo: string; aoFechar: () => void; /** Com algo selecionado, o primeiro Esc só desfaz a seleção. */ aoEsc?: () => void; children: ReactNode }) {
  return (
    <Dialog.Root open onOpenChange={(v) => !v && aoFechar()}>
      <Dialog.Portal>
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

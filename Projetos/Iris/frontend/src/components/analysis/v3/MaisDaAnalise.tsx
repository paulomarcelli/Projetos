/**
 * As ações da análise no celular e no tablet: um botão só, ao lado de "Conversa | Análise", que abre a lista (como foi
 * feita, policy brief, PDF). No computador elas ficam à vista na barra do painel. Antes havia uma barra a mais só para
 * elas, e a leitura começava uma linha mais baixo.
 */
import { CircleHelp, Ellipsis, FileDown, Printer, type LucideIcon } from "lucide-react";
import { Popover } from "radix-ui";
import { useRef, useState } from "react";

export function MaisDaAnalise({ aoMetodo, aoBrief }: { aoMetodo: () => void; aoBrief: () => void }) {
  const [aberto, setAberto] = useState(false);
  // o portal entra na moldura .iris-v3, onde os tokens valem
  const [moldura, setMoldura] = useState<HTMLElement | null>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const escolheu = useRef(false);
  const opcoes: { nome: string; Icone: LucideIcon; faz: () => void }[] = [
    { nome: "Como foi feita?", Icone: CircleHelp, faz: aoMetodo },
    { nome: "Exportar policy brief", Icone: FileDown, faz: aoBrief },
    { nome: "Imprimir ou salvar em PDF", Icone: Printer, faz: () => window.print() },
  ];
  return (
    <Popover.Root
      open={aberto}
      onOpenChange={(v) => {
        if (v) setMoldura(document.querySelector<HTMLElement>(".iris-v3"));
        setAberto(v);
      }}
    >
      <Popover.Trigger ref={botao} aria-label="Mais opções da análise" className="grid size-11 shrink-0 place-items-center rounded-full text-v3-texto-2 hover:bg-v3-recuo hover:text-v3-texto aria-expanded:bg-v3-recuo print:hidden">
        <Ellipsis size={20} aria-hidden="true" />
      </Popover.Trigger>
      <Popover.Portal container={moldura}>
        <Popover.Content
          aria-label="Opções da análise"
          align="end"
          sideOffset={6}
          collisionPadding={12}
          // quem escolhe uma opção vai para a janela dela; fechar sem escolher devolve o foco ao botão
          onCloseAutoFocus={(e) => {
            if (escolheu.current) e.preventDefault();
            escolheu.current = false;
          }}
          className="z-50 flex min-w-60 flex-col rounded-[14px] border border-v3-linha bg-v3-elevada p-1.5 shadow-v3-elevada outline-none print:hidden"
        >
          {opcoes.map(({ nome, Icone, faz }) => (
            <button
              key={nome}
              type="button"
              className="flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-left v3-corpo text-v3-texto hover:bg-v3-recuo"
              onClick={() => {
                escolheu.current = true;
                botao.current?.focus();
                setAberto(false);
                faz();
              }}
            >
              <Icone size={18} aria-hidden="true" className="shrink-0 text-v3-texto-3" />
              {nome}
            </button>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

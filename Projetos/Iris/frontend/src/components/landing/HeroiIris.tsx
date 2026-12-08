/**
 * O título IRIS da landing (v7, design-system-v3 §29). Regra do Paulo: o IRIS grande fica no topo. Na v7 ele ganhou a
 * serifa editorial (Source Serif 4, já no projeto), cor chapada e nenhum efeito: saíram o gradiente da letra, o fio de
 * luz e a poeira de luz (PoeiraDeLuz.tsx ficou sem uso; apagar depende de aprovação).
 */
export function HeroiIris() {
  return (
    <h1 id="t-heroi" className="m-0 lp7-iris">
      IRIS
    </h1>
  );
}

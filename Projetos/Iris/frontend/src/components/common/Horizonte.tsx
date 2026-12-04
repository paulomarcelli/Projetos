/**
 * O arco do horizonte (Horizonte · Sofia, 04/12/2026): a assinatura visual da Iris.
 *
 * A curva da Terra vista de órbita, acendendo no amanhecer. Junta o círculo do Gemini (a forma de base), a luz que
 * atravessa a forma do Galaxy AI e o tema da Iris: o futuro é a linha onde o dia ainda vai nascer. A luz tem a ponta
 * nítida e clara à esquerda e a cauda difusa à direita (Gemini: "sharp leading edge, diffuse tail"), sempre avançando.
 *
 * Uso: uma vez por tela, atrás do conteúdo (o pai precisa de `relative isolate`), nunca sob texto corrido.
 * Decorativo: aria-hidden. A entrada (a luz que nasce) para com "reduzir movimento" e com "Reduzir sempre".
 * Figma: arquivo "Iris · Horizonte (redesign v3, Sofia)", componente "Arco do horizonte".
 */
export function ArcoDoHorizonte({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`hz-arco ${className}`}>
      <span className="hz-arco-atmosfera" />
      <span className="hz-arco-planeta" />
      <span className="hz-arco-amanhecer" />
    </div>
  );
}

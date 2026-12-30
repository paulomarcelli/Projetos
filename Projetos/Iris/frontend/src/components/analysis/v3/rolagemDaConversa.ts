const RESPIRO = 16;

/**
 * Enquanto a Iris responde, a conversa fica no fim (a pergunta e as etapas). Com a resposta pronta, a última pergunta
 * vai para o alto: a resposta costuma ser maior que a tela, e o começo dela é o que a pessoa quer ler.
 * `emCaixa`: a conversa rola dentro do painel dela; senão, quem rola é a janela.
 */
export function rolarConversa(lista: HTMLElement, respondendo: boolean, emCaixa: boolean) {
  const pergunta = respondendo ? undefined : [...lista.querySelectorAll<HTMLElement>("[data-turno]")].at(-1);
  const caixa = emCaixa ? lista.closest<HTMLElement>("[data-rolagem]") : null;
  if (!caixa) return (pergunta ?? lista.lastElementChild)?.scrollIntoView?.({ block: pergunta ? "start" : "end" });
  caixa.scrollTop = pergunta ? caixa.scrollTop + pergunta.getBoundingClientRect().top - caixa.getBoundingClientRect().top - RESPIRO : caixa.scrollHeight;
}

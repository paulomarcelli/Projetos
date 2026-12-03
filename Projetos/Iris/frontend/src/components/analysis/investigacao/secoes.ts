/**
 * As seções da investigação, na ordem da leitura em três camadas (pedido do Paulo, 24/11/2026): primeiro o que é
 * preciso entender (01, camada 1), depois o que é preciso investigar (02 e 03, camada 2; 04, mapa e linha do tempo)
 * e por fim as evidências (05, camada 3, recolhida). O índice fixo, as âncoras e os testes usam SECOES: trocar aqui
 * troca em todos os lugares.
 */
export const SECOES = [
  { id: "sec-visao", numero: "01", nome: "Visão", titulo: "Visão executiva", pergunta: "O que está acontecendo e por que isso importa?", camada: "Camada 1 de 3" },
  {
    id: "sec-analise",
    numero: "02",
    nome: "Análise",
    titulo: "Análise estratégica",
    pergunta: "O que determina o rumo, quem age e quais futuros podem surgir?",
    camada: "Camada 2 de 3",
  },
  {
    id: "sec-indicadores",
    numero: "03",
    nome: "Indicadores",
    titulo: "Indicadores de monitoramento",
    pergunta: "Que sinais confirmariam ou enfraqueceriam cada cenário?",
    camada: "Camada 2 de 3",
  },
  {
    id: "sec-exploracao",
    numero: "04",
    nome: "Mapa e tempo",
    titulo: "Mapa, linha do tempo e fontes",
    pergunta: "Quem se relaciona com quem, e em que ordem as coisas aconteceram?",
    camada: "",
  },
  {
    id: "sec-aprofundamento",
    numero: "05",
    nome: "Evidências",
    titulo: "Evidências e aprofundamento",
    pergunta: "De onde vêm as conclusões e onde o raciocínio pode falhar?",
    camada: "Camada 3 de 3",
  },
] as const;

/** Seções prontas, fora da tela por enquanto (voltam nas próximas partes). Não entram no índice. */
export const SECOES_EM_PAUSA = [
  { id: "sec-comparacao", numero: "—", nome: "Comparação", titulo: "Comparação estratégica", pergunta: "O que diferencia os futuros possíveis?" },
  { id: "sec-monitoramento", numero: "—", nome: "Monitoramento", titulo: "Monitoramento prospectivo", pergunta: "O que devemos observar daqui para frente?" },
] as const;

export type SecaoId = (typeof SECOES)[number]["id"] | (typeof SECOES_EM_PAUSA)[number]["id"];

/** Leva até uma seção respeitando "reduzir movimento" (a rolagem suave do CSS também respeita). */
export function irParaSecao(id: SecaoId) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduzir = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView?.({ behavior: reduzir ? "auto" : "smooth", block: "start" });
  // O cabeçalho da seção recebe o foco (sem rolar de novo), para o leitor de tela anunciar onde chegou.
  el.querySelector<HTMLElement>("[data-titulo-secao]")?.focus({ preventScroll: true });
  // Marca de chegada: um traço ciano breve ao lado do título (CSS; nenhum efeito com "reduzir movimento").
  el.classList.remove("secao-chegou");
  void el.offsetWidth;
  el.classList.add("secao-chegou");
}

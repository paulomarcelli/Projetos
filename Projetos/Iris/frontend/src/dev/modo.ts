/**
 * De onde vêm os documentos em desenvolvimento (`npm run dev`): a API ou os dados de teste de `fixtures.ts`. Em produção é
 * sempre "api", e o pacote sai sem os dados de teste.
 */
export type ModoDados = "api" | "pior" | "vazio" | "um";
const MODOS: ModoDados[] = ["api", "pior", "vazio", "um"];
const CHAVE = "iris:dev:dados";

export function modoDados(): ModoDados {
  if (!import.meta.env.DEV) return "api";
  try {
    const daUrl = new URLSearchParams(window.location.search).get("dados");
    if (daUrl && (MODOS as string[]).includes(daUrl)) {
      window.sessionStorage.setItem(CHAVE, daUrl);
      return daUrl as ModoDados;
    }
    const salvo = window.sessionStorage.getItem(CHAVE);
    if (salvo && (MODOS as string[]).includes(salvo)) return salvo as ModoDados;
  } catch {
    /* sem armazenamento: usa a API */
  }
  return "api";
}

export function definirModoDados(modo: ModoDados): void {
  try {
    window.sessionStorage.setItem(CHAVE, modo);
  } catch {
    /* ignora */
  }
  const url = new URL(window.location.href);
  if (modo === "api") url.searchParams.delete("dados");
  else url.searchParams.set("dados", modo);
  window.location.assign(url.toString());
}

/** O servidor recusou um pedido por falta de sessão (401): quem guarda a porta da plataforma confere e decide. */
const ouvintes = new Set<() => void>();

/** Avisa `f` quando um pedido volta 401. Devolve como parar de ouvir. */
export function aoPerderSessao(f: () => void): () => void {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
}

/** Chamada com o status de cada resposta do servidor (menos as de `/auth/*`, em que 401 é senha errada). */
export function conferirSessao(status: number): void {
  if (status === 401) ouvintes.forEach((f) => f());
}

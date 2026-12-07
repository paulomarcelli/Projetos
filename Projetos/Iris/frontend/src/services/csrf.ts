/**
 * Token CSRF da sessão (Fase 6). O servidor o entrega num cookie legível (`__Host-iris_csrf`, ou
 * `iris_csrf` em http) e exige o cabeçalho `X-Iris-CSRF` nos pedidos que mudam estado. Sem sessão,
 * não há cookie e nada é enviado.
 */
export function tokenCsrf(): string | undefined {
  if (typeof document === "undefined") return undefined;
  for (const parte of document.cookie.split(";")) {
    const [nome, ...valor] = parte.trim().split("=");
    if (nome === "__Host-iris_csrf" || nome === "iris_csrf") return decodeURIComponent(valor.join("="));
  }
  return undefined;
}

/** `{ "X-Iris-CSRF": token }` quando há sessão; `{}` sem ela. */
export function cabecalhoCsrf(): Record<string, string> {
  const token = tokenCsrf();
  return token ? { "X-Iris-CSRF": token } : {};
}

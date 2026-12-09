/**
 * Ponto ÚNICO de integração das telas de autenticação (entrar, criar conta, recuperar e
 * redefinir senha) com o servidor (Fase 6, rotas `/auth/*` em backend/api/routes_auth.py).
 *
 * - A sessão é um cookie httpOnly emitido pelo servidor; nada de token no navegador.
 * - A senha vai só no corpo da requisição; nunca é guardada.
 * - Recuperar e redefinir a senha dependem do envio de e-mail, que ainda não existe no servidor:
 *   ele responde 503 `indisponivel`, e as telas mostram isso (nunca "e-mail enviado").
 * - As mensagens do servidor não revelam se um e-mail tem conta.
 * - Nenhuma chave secreta em variáveis `VITE_*`, que são públicas no build.
 */
import { API_BASE } from "../config/env";
import { cabecalhoCsrf } from "./csrf";

export type CampoAuth = "nome" | "email" | "senha" | "confirmacao" | "token";

export type ResultadoAuth =
  /** `confirmarEmail`: o servidor exige confirmar o e-mail antes do primeiro acesso (cadastro). */
  | { tipo: "ok"; confirmarEmail?: boolean }
  | { tipo: "erro"; mensagem: string; campo?: CampoAuth }
  | { tipo: "indisponivel" };

export type Conta = { id: string; nome: string; email: string; google: boolean };
/** `apple`: opcional porque o servidor ainda não tem o login com a Apple; sem o campo, o botão fica escondido. */
export type Situacao = { usuario: Conta | null; loginExigido: boolean; google: boolean; apple?: boolean; emailEnvio: boolean };

/** Início do login com o Google: navegação de página inteira (o servidor redireciona ao Google). */
export const ENTRAR_COM_GOOGLE = `${API_BASE}/auth/google/inicio`;

/** Início do login com a Apple (preparado; o servidor ainda não tem esta rota, e o botão só aparece com `apple: true`). */
export const ENTRAR_COM_APPLE = `${API_BASE}/auth/apple/inicio`;

const SEM_CONEXAO = "Não foi possível falar com o servidor. Confira a conexão e tente de novo.";
const CONTA_NAO_CRIADA = "Não foi possível criar a conta com estes dados. Se você já tem conta, entre com a sua senha.";

function resultado(status: number, dados: Record<string, unknown>): ResultadoAuth {
  if (status >= 200 && status < 300) return { tipo: "ok", confirmarEmail: dados.confirmar_email === true };
  // 404, 405 e 501: sem servidor de login (ex.: a prévia estática no GitHub Pages recusa POST com 405).
  if (status === 503 || status === 404 || status === 405 || status === 501) return { tipo: "indisponivel" };
  if (status === 422) return { tipo: "erro", mensagem: "Confira os dados: e-mail válido e senha de 8 a 128 caracteres." };
  const mensagem = typeof dados.detail === "string" ? dados.detail : "Não foi possível concluir. Tente de novo.";
  return { tipo: "erro", mensagem };
}

async function chamar(caminho: string, corpo?: unknown): Promise<ResultadoAuth> {
  try {
    const r = await fetch(`${API_BASE}${caminho}`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", Accept: "application/json", ...cabecalhoCsrf() },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
    const dados = (await r.json().catch(() => ({}))) as Record<string, unknown>;
    return resultado(r.status, dados ?? {});
  } catch {
    return { tipo: "erro", mensagem: SEM_CONEXAO };
  }
}

/** A situação do login no servidor (`GET /auth/eu`); `null` se o servidor não respondeu. */
export async function situacao(): Promise<Situacao | null> {
  try {
    const r = await fetch(`${API_BASE}/auth/eu`, { credentials: "same-origin", headers: { Accept: "application/json" } });
    if (!r.ok) return null;
    const d = (await r.json()) as { usuario: Conta | null; login_exigido: boolean; google: boolean; apple?: boolean; email_envio: boolean };
    return { usuario: d.usuario, loginExigido: d.login_exigido, google: d.google, apple: d.apple ?? false, emailEnvio: d.email_envio };
  } catch {
    return null;
  }
}

export const autenticacao = {
  entrar: (dados: { email: string; senha: string }) => chamar("/auth/entrar", dados),
  /**
   * O servidor responde igual exista ou não o e-mail e só abre a sessão para a conta nova. A
   * confirmação vem de `/auth/eu`; sem sessão, a mensagem não diz se o e-mail já tinha conta.
   */
  criarConta: async (dados: { nome: string; email: string; senha: string }): Promise<ResultadoAuth> => {
    const r = await chamar("/auth/criar-conta", dados);
    if (r.tipo !== "ok" || r.confirmarEmail) return r;
    const s = await situacao();
    return s?.usuario ? r : { tipo: "erro", mensagem: CONTA_NAO_CRIADA };
  },
  /** A resposta deve ser a mesma exista ou não a conta (não revela quem está cadastrado). */
  solicitarRecuperacao: (dados: { email: string }) => chamar("/auth/recuperar-senha", dados),
  redefinirSenha: (dados: { token: string; senha: string }) => chamar("/auth/redefinir-senha", dados),
  sair: () => chamar("/auth/sair"),
};

/** A autenticação existe no servidor (Fase 6): a tela de entrada não mostra mais a nota de acesso aberto. */
export const AUTENTICACAO_DISPONIVEL = true;

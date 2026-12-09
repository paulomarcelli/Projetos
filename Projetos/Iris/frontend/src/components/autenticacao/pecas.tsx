/**
 * Peças das telas de conta v3 (design-system-v3.md §15.1; Figma, página 08). Só tokens `--color-v3-*` (a moldura
 * LayoutConta é `.iris-v3`).
 *
 * Acessibilidade dos campos:
 * - cada campo tem <label> real; a dica (regras da senha) e o erro entram em `aria-describedby`;
 * - o erro fica logo abaixo do campo (triângulo + frase, borda `erro`) e NÃO é `role="alert"`: no envio, um resumo só
 *   ("2 campos precisam de ajuste.") é anunciado e o foco vai ao primeiro campo inválido, que lê o próprio erro (B6);
 * - foco: o anel único do DS (§16.8), 2 px `foco` afastado 2 px; a borda não muda.
 */
import { AlertTriangle, Check, Eye, EyeOff, Info, Loader2, type LucideIcon } from "lucide-react";
import { useEffect, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { ROTAS } from "../../config/rotas";
import { ENTRAR_COM_APPLE, ENTRAR_COM_GOOGLE, situacao } from "../../services/autenticacao";
import { REGRAS_SENHA } from "../../utils/validadores";

interface PropsCampo extends Omit<InputHTMLAttributes<HTMLInputElement>, "id"> {
  id: string;
  rotulo: string;
  erro?: string;
  /** Texto de ajuda sempre visível (ligado ao campo por aria-describedby). */
  dica?: ReactNode;
  /** Botão sobreposto à direita do campo (ex.: mostrar senha). */
  sufixo?: ReactNode;
  /** Linha logo abaixo do campo, à direita (ex.: "Esqueci a senha"). */
  abaixo?: ReactNode;
  /** v4 (§18.7): ícone decorativo à esquerda, dentro do campo (Mail, Lock, User). O rótulo continua sendo o <label>. */
  icone?: LucideIcon;
}

export function Campo({ id, rotulo, erro, dica, sufixo, abaixo, icone: Icone, className = "", ...resto }: PropsCampo) {
  const descritores = [dica ? `${id}-dica` : null, erro ? `${id}-erro` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="v3-legenda font-medium text-v3-texto">
        {rotulo}
      </label>
      <div className="relative">
        {Icone && <Icone size={18} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 z-[1] -translate-y-1/2 text-v3-texto-3" />}
        <input
          id={id}
          className={`v3-campo ${Icone ? "v3-campo-com-icone" : ""} ${sufixo ? "pr-12" : ""} ${erro ? "border-v3-erro" : ""} ${className}`}
          aria-invalid={erro ? true : undefined}
          aria-describedby={descritores}
          {...resto}
        />
        {sufixo}
      </div>
      {dica && <div id={`${id}-dica`}>{dica}</div>}
      {erro && (
        <p id={`${id}-erro`} className="m-0 flex items-start gap-1.5 v3-legenda text-v3-erro">
          <AlertTriangle size={14} aria-hidden="true" className="mt-[3px] shrink-0" />
          {erro}
        </p>
      )}
      {abaixo && <div className="flex justify-end">{abaixo}</div>}
    </div>
  );
}

/** Campo de senha com o olho dentro (Figma 45:40): botão de 44 px que anuncia o estado com aria-pressed. */
export function CampoSenha(props: Omit<PropsCampo, "type" | "sufixo">) {
  const [ver, setVer] = useState(false);
  return (
    <Campo
      {...props}
      type={ver ? "text" : "password"}
      sufixo={
        <button
          type="button"
          className="absolute top-0 right-0 grid size-11 place-items-center rounded-[10px] text-v3-texto-2 hover:text-v3-texto"
          aria-label={ver ? "Esconder a senha" : "Mostrar a senha"}
          aria-pressed={ver}
          onClick={() => setVer((v) => !v)}
        >
          {ver ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      }
    />
  );
}

/**
 * Regras da senha (Figma 45:51): forma + palavra. Pendente = círculo vazio + "falta"; cumprida = traço de certo + "ok".
 * Nunca verde (não é estado do sistema). A lista é lida pelo `aria-describedby` do campo e avisa a mudança (polite).
 */
export function RegrasDaSenha({ senha }: { senha: string }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-1 p-0" aria-live="polite">
      {REGRAS_SENHA.map((r) => {
        const ok = r.ok(senha);
        return (
          <li key={r.id} className="flex items-center gap-2 v3-legenda text-v3-texto-2">
            <span aria-hidden="true" className="grid size-4 place-items-center text-v3-texto">
              {ok ? <Check size={14} strokeWidth={2.25} /> : <span className="size-2.5 rounded-full border border-v3-texto-3" />}
            </span>
            {r.texto}
            <span className="v3-dados text-v3-texto-3">{ok ? "ok" : "falta"}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Botão primário de largura toda: durante a espera, mostra o progresso e não aceita um segundo envio. */
export function BotaoEnviar({ carregando, children, rotuloCarregando }: { carregando: boolean; children: ReactNode; rotuloCarregando: string }) {
  return (
    <button type="submit" className="v3-botao v3-botao-primario w-full" aria-disabled={carregando || undefined} aria-busy={carregando || undefined}>
      {carregando ? (
        <>
          <Loader2 size={18} aria-hidden="true" className="v3-gira" />
          {rotuloCarregando}
        </>
      ) : (
        children
      )}
    </button>
  );
}

/** Cabeçalho de cada tela: h1 (Inter na v4) (recebe o foco na troca de tela) e uma frase de apoio. */
export function TituloAuth({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h1 tabIndex={-1} className="m-0 v3-titulo text-v3-texto outline-none">
        {titulo}
      </h1>
      {children && <p className="m-0 v3-corpo text-v3-texto-2">{children}</p>}
    </div>
  );
}

/**
 * Nota de acesso aberto (Figma 45:52): aparece ANTES do envio enquanto a autenticação não existe. Depois do envio, o
 * resultado abaixo do botão a substitui (para não repetir).
 */
export function NotaAcessoAberto() {
  return (
    <div role="note" className="flex gap-3 rounded-[12px] border border-v3-linha bg-v3-recuo px-4 py-3">
      <Info size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-v3-acao" />
      <div className="flex flex-col items-start gap-1.5 v3-legenda text-v3-texto-2">
        <p className="m-0">Contas ainda não existem nesta versão: nenhuma senha é verificada e o acesso à plataforma é aberto.</p>
        <Link to={ROTAS.inicio} className="v3-link inline-flex min-h-6 items-center py-0.5 max-md:min-h-11">
          Ir para a plataforma <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}

const INDISPONIVEL = {
  entrar: { titulo: "Login ainda não disponível", oQue: "nenhuma senha foi verificada" },
  criar: { titulo: "Cadastro ainda não disponível", oQue: "nenhuma conta foi criada e nenhum dado foi enviado" },
  recuperar: { titulo: "Recuperação ainda não disponível", oQue: "nenhuma mensagem foi enviada", email: true },
  redefinir: { titulo: "Redefinição ainda não disponível", oQue: "a senha não foi alterada", email: true },
} as const;

export type TelaDeConta = keyof typeof INDISPONIVEL;

/**
 * Resultado indisponível (Figma 45:96): o Aviso alerta logo abaixo do botão, na coluna, com o que NÃO aconteceu e a
 * saída honesta. `role="alert"`, só depois do envio.
 */
export function ResultadoIndisponivel({ tela }: { tela: TelaDeConta }) {
  const navegar = useNavigate();
  const t = INDISPONIVEL[tela];
  return (
    <div role="alert" className="v3-entra flex gap-3 rounded-[12px] border border-v3-atencao/40 border-l-[3px] border-l-v3-atencao bg-v3-atencao-suave px-4 py-4">
      <AlertTriangle size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-v3-atencao" />
      <div className="flex min-w-0 flex-col items-start gap-3">
        <div className="flex flex-col gap-1">
          <p className="m-0 font-semibold v3-corpo text-v3-texto">{t.titulo}</p>
          <p className="m-0 v3-legenda text-v3-texto-2">
            {"email" in t
              ? `O envio de e-mail ainda não está configurado no servidor, então ${t.oQue}.`
              : `A autenticação ainda não existe no servidor, então ${t.oQue}. Nesta versão, o acesso à plataforma é aberto.`}
          </p>
        </div>
        <button type="button" className="v3-botao v3-botao-secundario" onClick={() => navegar(ROTAS.inicio)}>
          Continuar para a plataforma
        </button>
      </div>
    </div>
  );
}

/** Erro que o servidor devolver sem campo (futuro): mesma posição do resultado. */
export function ResultadoErro({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="v3-entra flex gap-3 rounded-[12px] border border-v3-erro/40 border-l-[3px] border-l-v3-erro bg-v3-erro-suave px-4 py-3.5 v3-legenda text-v3-texto">
      <AlertTriangle size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-v3-erro" />
      {children}
    </div>
  );
}

/**
 * Resumo do envio com erro (B6): uma frase só, anunciada; os erros de cada campo ficam no aria-describedby.
 * `vez` muda a cada envio, para o leitor de tela anunciar de novo.
 */
export function ResumoDeErros({ quantos, vez }: { quantos: number; vez: number }) {
  if (!quantos) return null;
  return (
    <p key={vez} role="alert" className="sr-only">
      {quantos === 1 ? "1 campo precisa de ajuste." : `${quantos} campos precisam de ajuste.`}
    </p>
  );
}

/** Link de texto solto da conta: alvo mínimo de 24 px (44 no celular), §16.9. */
export function LinkDeConta({ para, children, className = "" }: { para: string; children: ReactNode; className?: string }) {
  return (
    <Link to={para} className={`v3-link inline-flex min-h-6 items-center gap-1.5 py-0.5 max-md:min-h-11 ${className}`}>
      {children}
    </Link>
  );
}

export function VoltarParaEntrada() {
  return (
    <LinkDeConta para={ROTAS.entrar} className="w-fit">
      <span aria-hidden="true">←</span> Voltar para a entrada
    </LinkDeConta>
  );
}

// ------------------------------------------------------------------ provedores (Google e Apple)

/** Quais provedores o servidor diz que estão configurados (`GET /auth/eu`). Sem resposta, nenhum aparece. */
export function useProvedores() {
  const [p, setP] = useState({ google: false, apple: false });
  useEffect(() => {
    let vivo = true;
    void situacao().then((s) => vivo && setP({ google: Boolean(s?.google), apple: Boolean(s?.apple) }));
    return () => {
      vivo = false;
    };
  }, []);
  return p;
}

/** O "G" oficial do Google, nas quatro cores da marca (diretrizes de marca do Sign in with Google: o G nunca muda de cor). */
function LogoGoogle() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48" className="shrink-0">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/** A maçã da Apple, numa cor só (a do texto do botão), como pedem as diretrizes do Sign in with Apple. */
function LogoApple() {
  return (
    <svg aria-hidden="true" width="16" height="18" viewBox="0 0 814 1000" className="-mt-0.5 shrink-0" fill="currentColor">
      <path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 40.8s-105.6-57-155.5-127C46.7 790.7 0 663 0 541.8c0-194.4 126.4-297.5 250.8-297.5 66.1 0 121.2 43.4 162.7 43.4 39.5 0 101.1-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z" />
    </svg>
  );
}

/**
 * Área de provedores: Google e Apple em cima, o divisor "ou" e depois o formulário de e-mail (quem chama põe o
 * formulário). Cada botão é uma navegação de página inteira para o início do login no servidor. Só aparece o que o
 * servidor diz estar configurado; sem nenhum, a área some inteira (nem o divisor fica).
 * Cores: as das diretrizes de cada marca, nos dois temas (Google: claro branco / escuro #131314; Apple: preto no claro,
 * branco no escuro).
 */
export function AreaDeProvedores({ google, apple }: { google: boolean; apple: boolean }) {
  if (!google && !apple) return null;
  return (
    <div className="v3-entra flex flex-col gap-5">
      <div className="flex flex-col gap-2.5">
        {google && (
          <a href={ENTRAR_COM_GOOGLE} className="v4-botao-provedor v4-provedor-google">
            <LogoGoogle />
            Continuar com o Google
          </a>
        )}
        {apple && (
          <a href={ENTRAR_COM_APPLE} className="v4-botao-provedor v4-provedor-apple">
            <LogoApple />
            Continuar com a Apple
          </a>
        )}
      </div>
      <div className="v4-divisor-ou" role="separator" aria-label="ou">
        <span aria-hidden="true">ou</span>
      </div>
    </div>
  );
}

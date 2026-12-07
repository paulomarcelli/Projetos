/**
 * Entrar (design-system-v3.md §15.3; Figma 47:26). Dentro da moldura única `LayoutConta`, com as mesmas peças das outras
 * três telas: a foto e a pílula "Cristal" do `sign-in-page.tsx` saíram (B14), e o "Manter conectado" também (não existe
 * sessão no servidor; volta quando existir).
 *
 * Fluxo: validação própria em português (`noValidate`, B5) → `autenticacao.entrar` →
 *   - ok: só então leva à plataforma (nunca antes de o servidor confirmar);
 *   - erro: a mensagem do servidor, no campo ou abaixo do botão;
 *   - indisponível (servidor sem as rotas de login): diz que nenhuma senha foi verificada, sem fingir login.
 * "Entrar com o Google" (Fase 6) só aparece quando o servidor diz que está configurado (`GET /auth/eu`); é uma
 * navegação de página inteira para `/auth/google/inicio`. Se o Google falhar, o servidor volta com `?erro=google`.
 */
import { Lock, Mail } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import {
  BotaoEnviar,
  Campo,
  CampoSenha,
  LinkDeConta,
  NotaAcessoAberto,
  ResultadoErro,
  ResultadoIndisponivel,
  ResumoDeErros,
  TituloAuth,
} from "../../components/autenticacao/pecas";
import { ROTAS } from "../../config/rotas";
import { AUTENTICACAO_DISPONIVEL, ENTRAR_COM_GOOGLE, autenticacao, situacao, type ResultadoAuth } from "../../services/autenticacao";
import { validarEmail } from "../../utils/validadores";

type Erros = { email?: string; senha?: string };

export function PaginaEntrar() {
  const id = useId();
  const navegar = useNavigate();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erros, setErros] = useState<Erros>({});
  const [vez, setVez] = useState(0);
  const [carregando, setCarregando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoAuth | null>(null);
  const [google, setGoogle] = useState(false);
  const [parametros] = useSearchParams();
  const erroDoGoogle = parametros.get("erro") === "google";

  useEffect(() => {
    let vivo = true;
    void situacao().then((s) => vivo && setGoogle(Boolean(s?.google)));
    return () => {
      vivo = false;
    };
  }, []);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (carregando) return;
    const novos: Erros = { email: validarEmail(email), senha: senha ? undefined : "Digite a sua senha." };
    setErros(novos);
    setVez((v) => v + 1);
    setResultado(null);
    const primeiro = (["email", "senha"] as const).find((c) => novos[c]);
    if (primeiro) return document.getElementById(`${id}-${primeiro}`)?.focus();
    setCarregando(true);
    const r = await autenticacao.entrar({ email: email.trim(), senha });
    setCarregando(false);
    if (r.tipo === "ok") return navegar(ROTAS.inicio);
    if (r.tipo === "erro" && (r.campo === "email" || r.campo === "senha")) setErros({ [r.campo]: r.mensagem });
    setResultado(r);
  };

  const quantos = Object.values(erros).filter(Boolean).length;

  return (
    <div className="flex flex-col gap-6">
      <TituloAuth titulo="Entrar">Entre para continuar as suas investigações.</TituloAuth>
      {!AUTENTICACAO_DISPONIVEL && !resultado && <NotaAcessoAberto />}

      <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
        <ResumoDeErros quantos={quantos} vez={vez} />
        <Campo
          id={`${id}-email`}
          name="email"
          rotulo="E-mail"
          icone={Mail}
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="nome@instituicao.org"
          value={email}
          erro={erros.email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <CampoSenha
          id={`${id}-senha`}
          name="password"
          rotulo="Senha"
          icone={Lock}
          autoComplete="current-password"
          value={senha}
          erro={erros.senha}
          onChange={(e) => setSenha(e.target.value)}
          abaixo={<LinkDeConta para={ROTAS.recuperarSenha}>Esqueci a senha</LinkDeConta>}
        />
        <BotaoEnviar carregando={carregando} rotuloCarregando="Entrando…">
          Entrar
        </BotaoEnviar>
      </form>

      {google && (
        <a href={ENTRAR_COM_GOOGLE} className="v3-botao v3-botao-secundario w-full">
          Entrar com o Google
        </a>
      )}
      {erroDoGoogle && !resultado && <ResultadoErro>Não foi possível entrar com o Google. Tente de novo.</ResultadoErro>}

      {resultado?.tipo === "indisponivel" && <ResultadoIndisponivel tela="entrar" />}
      {resultado?.tipo === "erro" && !resultado.campo && <ResultadoErro>{resultado.mensagem}</ResultadoErro>}

      <p className="m-0 flex flex-wrap items-center gap-x-1.5 v3-corpo text-v3-texto-2">
        Novo por aqui?
        <LinkDeConta para={ROTAS.criarConta}>Criar conta</LinkDeConta>
      </p>
    </div>
  );
}

export default PaginaEntrar;

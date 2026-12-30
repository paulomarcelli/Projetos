/**
 * Criar conta.
 *
 * Só os campos necessários: nome, e-mail institucional, senha e a confirmação (a senha não é
 * mostrada por padrão, então a confirmação evita erro de digitação). Nada de cargo, instituição
 * ou telefone. O aceite de termos e da política de privacidade ainda não aparece porque essas
 * páginas não existem; quando existirem, entra como caixa obrigatória com links para elas.
 *
 * Validação: no envio, com mensagem específica por campo e foco no primeiro inválido; as regras
 * da senha ficam visíveis o tempo todo e são marcadas enquanto se digita.
 * Google (rev7): o mesmo "Continuar com o Google" da entrada, no alto e só quando o servidor diz que está
 * configurado; a conta nasce no servidor na volta do Google.
 * Resultado: `ok` mostra o estado "confirme o e-mail" (só depois do servidor); `indisponivel`
 * (situação atual) diz que nenhuma conta foi criada.
 */
import { Lock, Mail, MailCheck, User } from "lucide-react";
import { useId, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  BotaoEnviar,
  EntrarComGoogle,
  Campo,
  CampoSenha,
  LinkDeConta,
  RegrasDaSenha,
  ResultadoErro,
  ResultadoIndisponivel,
  ResumoDeErros,
  TituloAuth,
  useSituacao,
  useVolta,
} from "../../components/autenticacao/pecas";
import { autenticacao, type CampoAuth, type ResultadoAuth } from "../../services/autenticacao";
import { validarEmail, validarSenhaNova } from "../../utils/validadores";
import { ROTAS } from "../../config/rotas";

type Erros = Partial<Record<CampoAuth, string>>;

export function PaginaCriarConta() {
  const id = useId();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [erros, setErros] = useState<Erros>({});
  const [vez, setVez] = useState(0);
  const [carregando, setCarregando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoAuth | null>(null);
  const navegar = useNavigate();
  const situacao = useSituacao();
  const volta = useVolta();

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (carregando) return;
    const novos: Erros = {
      nome: nome.trim().length >= 2 ? undefined : "Digite o seu nome.",
      email: validarEmail(email),
      senha: validarSenhaNova(senha),
      confirmacao: !confirmacao ? "Repita a senha." : confirmacao === senha ? undefined : "As duas senhas precisam ser iguais.",
    };
    setErros(novos);
    setVez((v) => v + 1);
    setResultado(null);
    const primeiro = (["nome", "email", "senha", "confirmacao"] as const).find((c) => novos[c]);
    if (primeiro) return document.getElementById(`${id}-${primeiro}`)?.focus();

    setCarregando(true);
    const r = await autenticacao.criarConta({ nome: nome.trim(), email: email.trim(), senha });
    setCarregando(false);
    if (r.tipo === "erro" && r.campo) setErros({ [r.campo]: r.mensagem });
    // Conta criada e sessão aberta: vai direto para o app, como a entrada faz.
    if (r.tipo === "ok" && !r.confirmarEmail) return navegar(volta.destino);
    setResultado(r);
  };

  // Conta criada com confirmação de e-mail pendente: a tela vira o próximo passo. Com a sessão
  // aberta, `enviar` já levou ao app.
  if (resultado?.tipo === "ok") {
    return (
      <div className="flex flex-col gap-6">
        <MailCheck size={28} strokeWidth={1.5} aria-hidden="true" className="text-v3-acao" />
        <TituloAuth titulo="Confirme o seu e-mail">
          Enviamos um link de confirmação para <span className="text-v3-texto">{email.trim()}</span>. Abra-o para ativar a conta; depois, entre com o seu e-mail e senha.
        </TituloAuth>
        <Link to={volta.em(ROTAS.entrar)} className="v3-botao v3-botao-secundario w-full">
          Ir para a entrada
        </Link>
      </div>
    );
  }

  const quantos = Object.values(erros).filter(Boolean).length;

  return (
    <div className="flex flex-col gap-6">
      <TituloAuth titulo="Crie a sua conta">Só o necessário para começar: nome, e-mail e senha.</TituloAuth>
      <EntrarComGoogle visivel={Boolean(situacao?.google)} />

      <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
        <ResumoDeErros quantos={quantos} vez={vez} />
        <Campo id={`${id}-nome`} name="name" rotulo="Nome" icone={User} autoComplete="name" value={nome} erro={erros.nome} onChange={(e) => setNome(e.target.value)} />
        <Campo
          id={`${id}-email`}
          name="email"
          rotulo="E-mail"
          icone={Mail}
          type="email"
          spellCheck={false}
          autoComplete="email"
          inputMode="email"
          placeholder="nome@instituicao.org"
          value={email}
          erro={erros.email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <CampoSenha
          id={`${id}-senha`}
          name="new-password"
          rotulo="Senha"
          icone={Lock}
          autoComplete="new-password"
          value={senha}
          erro={erros.senha}
          dica={<RegrasDaSenha senha={senha} />}
          onChange={(e) => setSenha(e.target.value)}
        />
        <CampoSenha
          id={`${id}-confirmacao`}
          name="confirm-password"
          rotulo="Confirmar senha"
          icone={Lock}
          autoComplete="new-password"
          value={confirmacao}
          erro={erros.confirmacao}
          onChange={(e) => setConfirmacao(e.target.value)}
        />
        <BotaoEnviar carregando={carregando} rotuloCarregando="Criando a conta…">
          Criar conta
        </BotaoEnviar>
      </form>

      {resultado?.tipo === "indisponivel" && <ResultadoIndisponivel tela="criar" loginExigido={situacao?.loginExigido} />}
      {resultado?.tipo === "erro" && !resultado.campo && <ResultadoErro>{resultado.mensagem}</ResultadoErro>}

      <p className="m-0 flex flex-wrap items-center gap-x-1.5 v3-corpo text-v3-texto-2">
        Já tem conta?
        <LinkDeConta para={volta.em(ROTAS.entrar)}>Entrar</LinkDeConta>
      </p>
    </div>
  );
}

export default PaginaCriarConta;

/**
 * A porta da plataforma. Quando o servidor exige conta (`login_exigido` em `GET /auth/eu`), quem chega sem sessão vai para
 * Entrar antes de preencher qualquer coisa, e volta para o endereço que pediu. Com acesso livre, na prévia ou sem resposta
 * do servidor, ela fica aberta.
 *
 * Com sinal de sessão (o cookie do CSRF), a tela abre já e a conferência corre junto. Sem ele, a espera é no fundo liso,
 * para não mostrar a plataforma a quem vai sair dela. Se a sessão acaba no meio do uso, o pedido recusado chama a conferência.
 */
import { useEffect, useState, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { PREVIA } from "../config/env";
import { ROTAS } from "../config/rotas";
import { situacao } from "../services/autenticacao";
import { tokenCsrf } from "../services/csrf";
import { aoPerderSessao } from "../services/sessao";

export function PortaDeEntrada({ children }: { children: ReactNode }) {
  const { pathname, search } = useLocation();
  const [acesso, setAcesso] = useState<"conferindo" | "livre" | "entrar">(PREVIA || tokenCsrf() ? "livre" : "conferindo");
  useEffect(() => {
    if (PREVIA) return;
    let vivo = true;
    const conferir = () => void situacao().then((s) => vivo && setAcesso(s?.loginExigido && !s.usuario ? "entrar" : "livre"));
    conferir();
    const parar = aoPerderSessao(conferir);
    return () => {
      vivo = false;
      parar();
    };
  }, []);

  if (acesso === "entrar") return <Navigate to={ROTAS.entrarPara(pathname + search)} replace />;
  return acesso === "livre" ? children : <div className="min-h-(--tela) bg-v3-fundo" />;
}

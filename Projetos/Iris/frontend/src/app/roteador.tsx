/** Todas as rotas do app: a página de apresentação, as telas de conta e a plataforma (/app), cada uma num arquivo à parte. */
import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useParams } from "react-router";
import { ROTAS } from "../config/rotas";
import { TituloDaRota } from "../utils/tituloDaPagina";
import { AsOutrasTelas } from "./AsOutrasTelas";

const plataforma = () => import("./Plataforma");
/** De onde quer que a pessoa comece, o próximo passo costuma ser a plataforma. */
const DEPOIS = [plataforma];

const Plataforma = lazy(plataforma);
const PaginaLanding = lazy(() => import("../pages/Landing/PaginaLanding"));
const LayoutConta = lazy(() => import("../pages/Autenticacao/LayoutConta"));
const PaginaEntrar = lazy(() => import("../pages/Autenticacao/PaginaEntrar"));
const PaginaCriarConta = lazy(() => import("../pages/Autenticacao/PaginaCriarConta"));
const PaginaRecuperarSenha = lazy(() => import("../pages/Autenticacao/PaginaRecuperarSenha"));
const PaginaRedefinirSenha = lazy(() => import("../pages/Autenticacao/PaginaRedefinirSenha"));

/** Endereços antigos de documentos levam ao leitor de fontes. */
function RedirecionarDocumento() {
  const { id = "" } = useParams();
  return <Navigate to={ROTAS.fonte(id)} replace />;
}

export function Rotas() {
  return (
    <>
      <TituloDaRota />
      {/* Enquanto o arquivo chega, só o fundo: a espera é curta, e um esqueleto piscaria. */}
      <Suspense fallback={<div className="min-h-(--tela) bg-v3-fundo" />}>
        <Routes>
          <Route path={ROTAS.landing} element={<PaginaLanding />} />
          {/* As quatro telas de conta (§15.2 e §18.7): rota-pai com a moldura comum; só o cartão troca (com transição). */}
          <Route element={<LayoutConta />}>
            <Route path={ROTAS.entrar} element={<PaginaEntrar />} />
            <Route path={ROTAS.criarConta} element={<PaginaCriarConta />} />
            <Route path={ROTAS.recuperarSenha} element={<PaginaRecuperarSenha />} />
            <Route path={ROTAS.redefinirSenha} element={<PaginaRedefinirSenha />} />
          </Route>
          <Route path="/app/*" element={<Plataforma />} />
          <Route path="/documentos" element={<Navigate to={ROTAS.acervo} replace />} />
          <Route path="/documentos/:id" element={<RedirecionarDocumento />} />
          <Route path="*" element={<Navigate to={ROTAS.landing} replace />} />
        </Routes>
        <AsOutrasTelas telas={DEPOIS} />
      </Suspense>
    </>
  );
}

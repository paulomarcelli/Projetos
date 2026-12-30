/**
 * A plataforma (/app): o menu, a barra do topo e uma tela por endereço, cada uma no seu arquivo (a inicial vem junto). Trocar de
 * tela mantém a anterior até a próxima chegar, porque o roteador faz a troca como transição.
 */
import { lazy, Suspense } from "react";
import { Link, Navigate, Route, Routes } from "react-router";
import { Protecao } from "../components/common/Protecao";
import { LayoutDoApp } from "../components/layout/LayoutDoApp";
import { EstadoV3 } from "../components/v3/primitivos";
import { ROTAS } from "../config/rotas";
import { PaginaNovaComParametros } from "../pages/Research/PaginaNovaComParametros";
import { PaginaVisaoGeral } from "../pages/Research/PaginaVisaoGeral";
import { AsOutrasTelas, type Carregar } from "./AsOutrasTelas";
import { PortaDeEntrada } from "./PortaDeEntrada";

/** O endereço, depois de /app/, e o arquivo da tela. Na ordem de uso, que é a ordem em que chegam. */
const ARQUIVOS: Record<string, Carregar> = {
  "conversas/:id": () => import("../pages/Research/PaginaConversa"),
  "investigacoes/:id": () => import("../pages/Analysis/PaginaAnalise"),
  "investigacoes": () => import("../pages/Research/PaginaHistorico"),
  "investigacoes/:id/cenarios/:cenario": () => import("../pages/Analysis/PaginaCenario"),
  "relacoes/:id?": () => import("../pages/Relations/PaginaRelacoes"),
  "linha-do-tempo": () => import("../pages/LinhaDoTempo/PaginaLinhaDoTempo"),
  "monitoramento": () => import("../pages/Monitoramento/PaginaMonitoramento"),
  "base-cientifica": () => import("../pages/Research/PaginaExplorar"),
  "base-cientifica/:id": () => import("../pages/Research/PaginaDocumento"),
  "favoritos": () => import("../pages/Research/PaginaFavoritos"),
  "ajuda": () => import("../pages/Ajuda/PaginaAjuda"),
  "configuracoes": () => import("../pages/Configuracoes/PaginaConfiguracoes"),
  "configuracoes/acervo": () => import("../pages/Configuracoes/PaginaAcervo"),
  "configuracoes/acervo/:id": () => import("../pages/Research/PaginaDocumento").then((m) => ({ default: m.PaginaDocumentoDoAcervo })),
  "design-system": () => import("../pages/SistemaDeDesign/PaginaSistemaDeDesign"),
};
const TELAS = Object.entries(ARQUIVOS).map(([caminho, carregar]) => ({ caminho, Tela: lazy(carregar) }));
const AS_OUTRAS = Object.values(ARQUIVOS);

/** Endereços antigos: o mapa ganhou página própria, os cenários e os sinais vivem dentro de cada investigação, e as notícias
 *  são buscadas sob demanda dentro de cada análise. */
const ANTIGOS = { mapas: ROTAS.relacoes, cenarios: ROTAS.investigacoes, sinais: ROTAS.investigacoes, noticias: ROTAS.investigacoes };

function NaoEncontrado() {
  return (
    <EstadoV3
      titulo="Esta página não existe"
      nivel={1}
      acao={
        <Link to={ROTAS.inicio} className="v3-botao v3-botao-secundario v3-botao-pequeno">
          Voltar ao início
        </Link>
      }
    >
      O endereço pode estar errado ou o conteúdo foi movido.
    </EstadoV3>
  );
}

export function Plataforma() {
  return (
    <PortaDeEntrada>
      <LayoutDoApp>
        <Protecao>
          <Suspense fallback={<EstadoV3 tipo="carregando" titulo="Abrindo" moldura={false} />}>
            <Routes>
              <Route index element={<PaginaVisaoGeral />} />
              <Route path="nova" element={<PaginaNovaComParametros />} />
              {TELAS.map(({ caminho, Tela }) => (
                <Route key={caminho} path={caminho} element={<Tela />} />
              ))}
              {Object.entries(ANTIGOS).map(([caminho, destino]) => (
                <Route key={caminho} path={caminho} element={<Navigate to={destino} replace />} />
              ))}
              <Route path="*" element={<NaoEncontrado />} />
            </Routes>
            <AsOutrasTelas telas={AS_OUTRAS} />
          </Suspense>
        </Protecao>
      </LayoutDoApp>
    </PortaDeEntrada>
  );
}

export default Plataforma;

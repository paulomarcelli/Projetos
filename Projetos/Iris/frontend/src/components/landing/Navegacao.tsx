/**
 * Barra do topo da landing (v4, §18.8): logo nova, âncoras das seções, Entrar e Começar. Fica presa ao rolar e ganha
 * fundo e fio só depois de sair do topo (sem desfoque de fundo: desfocar o que rola por baixo custa a cada quadro).
 * As âncoras usam `LinkDeSalto`: com HashRouter (a prévia), um `<a href="#secao">` comum trocaria a rota.
 * Alvos de 44 px em tudo o que se toca. O tema segue a preferência do app (ou o sistema).
 */
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { LinkDeSalto } from "../common/LinkDeSalto";
import { MarcaDaPlataforma } from "../common/Marca";
import { ROTAS } from "../../config/rotas";

export const ANCORAS = [
  { alvo: "problema", rotulo: "O problema" },
  { alvo: "solucao", rotulo: "O que faz" },
  { alvo: "demonstracao", rotulo: "Como funciona" },
  { alvo: "metodo", rotulo: "Método" },
  { alvo: "projeto", rotulo: "Projeto" },
];

export function Navegacao() {
  const [rolou, setRolou] = useState(false);
  useEffect(() => {
    const aoRolar = () => setRolou(window.scrollY > 12);
    aoRolar();
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => window.removeEventListener("scroll", aoRolar);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 transition-[background-color,border-color] duration-200 ${rolou ? "border-b border-v3-linha bg-v3-fundo/95" : "border-b border-transparent"}`}
    >
      <nav aria-label="Principal" className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6 lg:gap-6">
        <Link to={ROTAS.landing} aria-label="Iris, início" className="flex min-h-11 shrink-0 items-center rounded-[10px]">
          <MarcaDaPlataforma altura={24} />
        </Link>
        <ul className="m-0 hidden list-none gap-1 p-0 lg:flex">
          {ANCORAS.map((a) => (
            <li key={a.alvo}>
              <LinkDeSalto alvo={a.alvo} className="inline-flex min-h-11 items-center rounded-[10px] px-3 v3-legenda font-medium text-v3-texto-2 hover:bg-v3-recuo hover:text-v3-texto">
                {a.rotulo}
              </LinkDeSalto>
            </li>
          ))}
        </ul>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <Link to={ROTAS.entrar} className="v3-botao v3-botao-fantasma max-sm:px-3">
            Entrar
          </Link>
          <Link to={ROTAS.inicio} className="v3-botao v3-botao-primario max-sm:px-3.5">
            Começar
          </Link>
        </div>
      </nav>
    </header>
  );
}

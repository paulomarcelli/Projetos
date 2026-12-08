/**
 * Barra do topo da landing (v4, §18.8): logo nova, âncoras das seções, Entrar e Começar. Fica presa ao rolar e ganha
 * fundo e fio só depois de sair do topo (sem desfoque de fundo: desfocar o que rola por baixo custa a cada quadro).
 * As âncoras usam `LinkDeSalto`: com HashRouter (a prévia), um `<a href="#secao">` comum trocaria a rota.
 * Alvos de 44 px em tudo o que se toca. O tema segue a preferência do app (ou o sistema).
 * v8 (§30): a âncora da seção que está no meio da tela ganha um traço (aria-current), vigiado por IntersectionObserver.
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

  // seção ativa: a que cruza a faixa do meio da tela
  const [ativa, setAtiva] = useState<string | null>(null);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const alvos = ANCORAS.map((a) => document.getElementById(a.alvo)).filter((e): e is HTMLElement => !!e);
    const obs = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) if (e.isIntersecting) setAtiva(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    alvos.forEach((a) => obs.observe(a));
    const noTopo = () => window.scrollY < 200 && setAtiva(null);
    window.addEventListener("scroll", noTopo, { passive: true });
    return () => {
      obs.disconnect();
      window.removeEventListener("scroll", noTopo);
    };
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 transition-[background-color,border-color] duration-200 ${rolou ? "border-b border-v3-linha bg-v3-fundo/95" : "border-b border-transparent"}`}
    >
      <nav aria-label="Principal" className="lp7-moldura flex h-16 items-center gap-4 lg:gap-6">
        <Link to={ROTAS.landing} aria-label="Iris, início" className="flex min-h-11 shrink-0 items-center rounded-[10px]">
          <MarcaDaPlataforma altura={24} />
        </Link>
        <ul className="m-0 hidden list-none gap-1 p-0 lg:flex">
          {ANCORAS.map((a) => (
            <li key={a.alvo}>
              <LinkDeSalto
                alvo={a.alvo}
                aria-current={ativa === a.alvo ? "location" : undefined}
                className="lp8-ancora inline-flex min-h-11 items-center px-3 text-[0.9375rem] text-v3-texto-2 transition-colors duration-200 hover:text-v3-texto"
              >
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

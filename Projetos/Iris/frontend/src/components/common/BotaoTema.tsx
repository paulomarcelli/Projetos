/**
 * O botão de tema da barra do topo. Lê e escreve o mesmo estado das Configurações (store/preferencias.ts), então os dois
 * nunca discordam.
 */
import { useId } from "react";
import { escolherTema, usePreferencias } from "../../store/preferencias";
import "./botao-tema.css";

/**
 * Sol (tema claro) e lua (tema escuro) num só desenho: o disco cresce e é recortado por um
 * círculo de máscara para virar lua crescente; os raios giram e somem. As transições estão no
 * CSS (botao-tema.css), em transform e opacity, e são desligadas com "reduzir movimento".
 * Por que CSS e não a biblioteca Motion: este botão vive no menu, presente em todas as páginas;
 * a Motion só é carregada nos trechos sob demanda (landing, timeline) e não deve entrar no
 * pacote principal por causa de um ícone.
 */
function Astro({ lua }: { lua: boolean }) {
  const id = useId();
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" className="astro-tema shrink-0" data-lua={lua || undefined}>
      <mask id={id}>
        <rect width="24" height="24" fill="white" />
        <circle className="astro-mordida" cx="16.5" cy="7.5" r="6" fill="black" />
      </mask>
      <circle className="astro-disco" cx="12" cy="12" r="5" fill="currentColor" mask={`url(#${id})`} />
      <g className="astro-raios" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          return <line key={i} x1={12 + Math.cos(a) * 8} y1={12 + Math.sin(a) * 8} x2={12 + Math.cos(a) * 10} y2={12 + Math.sin(a) * 10} />;
        })}
      </g>
    </svg>
  );
}

/** Centro do botão na janela: a troca de tema se espalha a partir dele. */
function centroDe(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/**
 * Só o ícone: sol no tema claro, lua no escuro. Vai na barra do topo, sempre à vista (mesmo com o menu recolhido e no
 * celular). Reativo: no hover o astro gira um pouco; ao pressionar, encolhe; ao trocar, o desenho se transforma (disco,
 * mordida e raios, em .astro-tema) e dá um giro. O nome acessível diz o que o clique faz.
 */
export function BotaoTema() {
  const { temaEfetivo } = usePreferencias();
  const claro = temaEfetivo === "claro";
  const acao = claro ? "Usar tema escuro" : "Usar tema claro";
  return (
    <button
      type="button"
      onClick={(e) => escolherTema(claro ? "escuro" : "claro", centroDe(e.currentTarget))}
      aria-label={acao}
      title={acao}
      className="botao-tema relative grid size-10 shrink-0 place-items-center rounded-full text-v3-texto-2 transition-[color,background-color,scale] duration-150 hover:bg-v3-recuo hover:text-v3-texto active:scale-[0.92]"
    >
      {/* key: remonta o invólucro a cada troca, para o giro rodar de novo */}
      <span key={claro ? "sol" : "lua"} className="botao-tema__giro grid place-items-center">
        <Astro lua={!claro} />
      </span>
    </button>
  );
}

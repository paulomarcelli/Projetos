import { useEffect, useRef, useState } from 'react';
import { MAP, NEIGHBORS } from '../../game/map';
import { playerById } from '../../game/players';
import { useStore } from '../../net/store';
import { useZoomPan } from './useZoomPan';
import { gravuras, pontos, perto } from './cartografia';
import type { GameMapProps } from './GameMap';
import type { Quadro } from './Mesa3D';
import { Brasao } from './Heraldica';
import './mesa.css';

const tamanho = { width: 1672, height: 941 };
const id = (i: number) => MAP.territories[i]!.id;
const indice = (s?: string | null) => MAP.territories.findIndex((t) => t.id === s);

export function Tabuleiro({
  view,
  selected,
  targets,
  destinations,
  chosen,
  onSelect,
  onClear,
  plano,
}: GameMapProps & { plano: () => void }) {
  const z = useZoomPan(tamanho),
    {
      vb: v,
      size: { w, h },
    } = z;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [livre, mostrar] = useState(false);
  const [nomes, nomear] = useState(false),
    [limites, dividir] = useState(true),
    [rotas, ligar] = useState(false);
  const [erro, falhou] = useState(false);
  const attack = useStore((s) => s.lastAttack),
    seq = useStore((s) => s.attackSeq);
  const donos = MAP.territories.map((t) => view && playerById(view.players, view.territories[t.id]?.owner));
  const naval = !!attack && NEIGHBORS.get(attack.from)?.some((a) => a.kind === 'sea' && a.id === attack.to) === true;
  const perdas = [attack?.attackerLosses ?? 0, attack?.defenderLosses ?? 0];
  const [porto, exibir] = useState(0);
  const mar = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (naval && seq && porto !== 1 && porto !== 3 && !matchMedia('(prefers-reduced-motion: reduce)').matches) exibir(2);
  }, [seq, naval]);
  const corA = playerById(view?.players ?? [], attack?.attacker)?.color ?? 'vermelho';
  const corB = playerById(view?.players ?? [], attack?.defender)?.color ?? 'azul';
  useEffect(() => {
    if (!porto || !mar.current) return;
    const el = mar.current;
    let ok = true,
      release: (() => void) | undefined,
      timer: number;
    import('./Porto')
      .then(async (m) => {
        if (!ok) return;
        const fim = await m.abrirPorto(el, porto === 1 ? ['vermelho'] : [corA, corB], perdas);
        if (!ok) {
          fim?.();
          return;
        }
        release = fim;
        if (porto === 2) timer = window.setTimeout(() => exibir(0), 3500);
      })
      .catch(() => {
        if (ok) {
          exibir(0);
          falhou(true);
        }
      });
    return () => {
      ok = false;
      window.clearTimeout(timer);
      release?.();
    };
  }, [porto, porto === 1 ? 0 : seq]);
  const dados: Quadro = {
    pausa: !!porto,
    naval,
    perdas,
    w,
    h,
    vb: v,
    seq,
    ativo: indice(selected),
    origem: indice(attack?.from),
    destino: indice(attack?.to),
    cores: donos.map((d) => d?.color!),
  };
  const ref = useRef(dados);
  ref.current = dados;
  useEffect(() => {
    const el = canvas.current!;
    let sair: (() => void) | undefined,
      ok = true;
    const falha = () => {
      if (ok) falhou(true);
    };
    el.addEventListener('webglcontextlost', falha);
    import('./Mesa3D')
      .then(async (m) => {
        if (!ok) return;
        const fim = await m.montar(el, () => ref.current);
        if (ok) sair = fim;
        else fim?.();
      })
      .catch(falha);
    return () => {
      ok = false;
      sair?.();
      el.removeEventListener('webglcontextlost', falha);
    };
  }, []);
  const viz = selected ? NEIGHBORS.get(selected) : null;
  function clicar(i: number) {
    if (z.consumeDrag()) return;
    if (i >= 0) {
      mostrar(false);
      onSelect(id(i));
    } else onClear();
  }
  return (
    <div className="map mesa" data-testid="game-map">
      <div
        ref={z.containerRef}
        className="map__viewport"
        {...z.handlers}
        tabIndex={0}
        role="group"
        aria-label="Maquete de Nárnia"
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClear();
          if (e.key === '+') z.zoomIn();
          if (e.key === '-') z.zoomOut();
          if (e.key === '0') z.reset();
          if (e.key === 'ArrowLeft') z.panBy(60, 0);
          if (e.key === 'ArrowRight') z.panBy(-60, 0);
          if (e.key === 'ArrowUp') z.panBy(0, 60);
          if (e.key === 'ArrowDown') z.panBy(0, -60);
        }}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          clicar(perto((e.clientX - r.left - v.tx) / v.s, (e.clientY - r.top - v.ty) / v.s));
        }}
      >
        <img
          alt=""
          src="/assets/mesa.png"
          style={{ position: 'absolute', left: v.tx, top: v.ty, width: 1672 * v.s, maxWidth: 'none' }}
          draggable={false}
        />
        <canvas
          ref={canvas}
          style={{ position: 'absolute', width: '100%', height: '100%', visibility: erro ? 'hidden' : 'visible' }}
        />
        <svg width={w} height={h} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          <g transform={`translate(${v.tx} ${v.ty}) scale(${v.s})`} fill="none" strokeLinecap="round">
            {!livre && limites && (
              <>
                <path d={gravuras} stroke="#321707" strokeOpacity=".78" strokeWidth={Math.max(3, 2.6 / v.s)} />
                <path d={gravuras} stroke="#ffe3a0" strokeWidth={Math.max(1.3, 1.15 / v.s)} />
              </>
            )}
            {MAP.connections
              .filter((c) => rotas || selected === c.a || selected === c.b)
              .map((c) => {
                const [x, y] = pontos[indice(c.a)]!,
                  [a, b] = pontos[indice(c.b)]!;
                return (
                  <path
                    key={c.a + c.b}
                    d={`M${x} ${y} Q${(x + a) / 2} ${(y + b) / 2 - 24} ${a} ${b}`}
                    stroke={chosen && (c.a === chosen || c.b === chosen) ? '#ffcc36' : 'white'}
                    strokeWidth={3 / v.s}
                    strokeDasharray={c.kind === 'sea' ? '5 10' : '3 6'}
                    style={{ filter: 'drop-shadow(0 1px 2px black)' }}
                  />
                );
              })}
          </g>
        </svg>
        {MAP.territories.map((t, i) => {
          const [x, y] = pontos[i]!,
            d = donos[i],
            n = view?.territories[t.id]?.armies ?? 0;
          const ativo = t.id === selected || chosen === t.id,
            alvo = targets?.has(t.id) || destinations?.has(t.id);
          const ligado = viz?.some((a) => a.id === t.id);
          const scale = Math.min(1.13, Math.max(0.3, v.s * (nomes ? 1.15 : 1.36)));
          return (
            <button
              key={t.id}
              data-territory={t.id}
              className={'medalha' + (ativo ? ' foco' : alvo ? ' alvo' : '')}
              aria-label={t.name + ', ' + (d?.name ?? 'livre') + ', ' + n + ' tropas'}
              title={t.name + ' · ' + d?.name}
              style={{
                left: v.tx + x * v.s,
                top: v.ty + (y + (nomes ? 20 : 11)) * v.s,
                opacity: livre ? 0 : selected && !ativo && !ligado ? 0.58 : 1,
                transform: 'translate(-50%,-50%) scale(' + scale + ')',
              }}
              onFocus={(e) => {
                if (e.currentTarget.matches(':focus-visible')) z.ensureVisible(x, y);
              }}
              onClick={(e) => {
                e.stopPropagation();
                clicar(i);
              }}
            >
              {d && (
                <b
                  style={{
                    background: 'var(--player-' + d.color + ')',
                    color: d.color === 'amarelo' || d.color === 'branco' ? '#251500' : 'white',
                  }}
                >
                  <Brasao cor={d.color} /> {n}
                </b>
              )}
              {(nomes || ativo || ligado) && <span>{t.name}</span>}
            </button>
          );
        })}
      </div>
      <div className="mesa-bar">
        <select
          aria-label="Localizar território"
          value={selected ?? ''}
          onChange={(e) => {
            const i = indice(e.target.value);
            clicar(i);
            if (i >= 0) z.ensureVisible(...pontos[i]!, 80);
          }}
        >
          <option value="">Territórios</option>
          {MAP.territories.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <button aria-pressed={livre} title="Ver a maquete sem marcadores" onClick={() => mostrar(!livre)}>
          Vista
        </button>
        <button
          aria-pressed={nomes}
          onClick={() => {
            mostrar(false);
            nomear(!nomes);
          }}
        >
          Nomes
        </button>
        <button
          aria-pressed={limites}
          onClick={() => {
            mostrar(false);
            dividir(!limites);
          }}
        >
          Divisas
        </button>
        <button
          aria-pressed={rotas}
          onClick={() => {
            mostrar(false);
            ligar(!rotas);
          }}
        >
          Rotas
        </button>
        <button onClick={() => exibir(1)}>Porto</button>
        <button onClick={plano}>{erro ? 'Sem WebGL · mapa 2D' : '2D'}</button>
      </div>
      {porto > 0 && (
        <div className="porto">
          <canvas key={porto} ref={mar} aria-label="Porto · toque na água para criar ondas" />
          <div>
            <strong>{porto === 1 ? 'Cair Paravel' : 'Batalha naval'}</strong>
            {porto === 1 && <button onClick={() => exibir(3)}>Ensaio naval</button>}
            {porto === 3 && <button onClick={() => exibir(1)}>Porto</button>}
            <button onClick={() => exibir(0)}>Voltar ao mapa</button>
          </div>
        </div>
      )}
      <div className="mesa-zoom">
        <button onClick={z.zoomIn} aria-label="Aproximar">
          +
        </button>
        <button aria-label="Afastar" onClick={z.zoomOut}>
          −
        </button>
        <button aria-label="Reenquadrar" onClick={z.reset}>
          ⌂
        </button>
      </div>
    </div>
  );
}

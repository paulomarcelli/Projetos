/**
 * O desenho do mapa de relações (geometria.ts e tracado.ts): o quadro, as curvas e os nomes. O que se garante aqui é a
 * calma do mapa: a mesma relação fica no mesmo lugar em todas as vistas, e escolher um país não mexe em nada.
 */
import { describe, expect, it } from "vitest";
import { aproximarEm, enquadrar, escalaDeCobertura, estaNoQuadro, FAIXA_DE_BAIXO, larguraDoTexto, limitarCamera, pontoDaCurva, territorioDoPais, textoDoRotulo, type NoPosto, type Retangulo } from "../components/relations/motor/geometria";
import { ligacoesDaVista, redeDaAnalise, VISTAS, type LigacaoNaVista } from "../components/relations/motor/rede";
import { abrirPais, acompanhar, desenhar, lugaresDoMundo } from "../components/relations/motor/tracado";
import { relacoesDeHojeDoExemplo } from "../previa/grafoDeExemplo";
import { INVESTIGACAO_EXEMPLO as r } from "../previa/investigacao-exemplo";
import type { Vista } from "../types/cenario";

const rede = redeDaAnalise(r, relacoesDeHojeDoExemplo(r));
const paises = rede.nos.filter((n) => n.especie === "pais");
const TELAS = { celular: { w: 358, h: 490 }, tablet: { w: 607, h: 620 }, analise: { w: 856, h: 479 }, pagina: { w: 755, h: 506 }, monitor: { w: 1500, h: 900 } };
const nada = () => false;

function desenho(tela: { w: number; h: number }, vista: Vista = "presente", aberto?: string, ligado: (x: LigacaoNaVista) => boolean = nada) {
  const cam = enquadrar(rede.nos, tela, rede.foco);
  const mundo = lugaresDoMundo(rede, cam, tela, { comInternos: true });
  const lugares = aberto ? abrirPais(mundo, rede, aberto, tela) : mundo;
  return { cam, d: desenhar(lugares, ligacoesDaVista(rede, vista), { vista, foco: rede.foco, tela, escolhidos: new Set(aberto ? [aberto] : []), ligado, comTexto: true }) };
}
const caixa = (n: NoPosto): Retangulo => {
  const w = larguraDoTexto(textoDoRotulo(n), 12.5, 600);
  const { x, y, ancora } = n.rotulo!;
  const x0 = ancora === "start" ? x : ancora === "end" ? x - w : x - w / 2;
  return { x0, y0: y - 11, x1: x0 + w, y1: y + 3 };
};
const toca = (a: Retangulo, b: Retangulo) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

describe("o quadro inicial", () => {
  it("na tela larga abraça o território inteiro de cada país e não deixa faixa vazia", () => {
    const tela = { w: 800, h: 400 };
    const cam = enquadrar(rede.nos, tela, rede.foco);
    for (const p of paises) {
      const t = territorioDoPais(p.isoNum!)!;
      expect(t.x0 * cam.k + cam.x, p.nome).toBeGreaterThanOrEqual(-0.5);
      expect(t.x1 * cam.k + cam.x, p.nome).toBeLessThanOrEqual(tela.w + 0.5);
      expect(t.y0 * cam.k + cam.y, p.nome).toBeGreaterThanOrEqual(-0.5);
      expect(t.y1 * cam.k + cam.y, p.nome).toBeLessThanOrEqual(tela.h + 0.5);
    }
    expect(cam.x).toBeLessThanOrEqual(0);
    expect(cam.y).toBeLessThanOrEqual(0);
    expect(960 * cam.k + cam.x).toBeGreaterThanOrEqual(tela.w - 0.5);
    expect(470 * cam.k + cam.y).toBeGreaterThanOrEqual(tela.h - 0.5);
  });

  it("no celular mostra a região do foco, e quem fica longe vira marca na borda", () => {
    const { d } = desenho(TELAS.celular);
    const de = (id: string) => d.nos.find((n) => n.no.id === id)!;
    expect(de("CHN").fora).toBe("direita");
    for (const id of ["BRA", "USA", "ARG", "VEN"]) expect(de(id).fora, id).toBeNull();
    // e o que está no quadro não cai debaixo dos controles
    for (const n of d.nos) if (!n.fora) expect(n.y, n.no.curto).toBeLessThan(TELAS.celular.h - FAIXA_DE_BAIXO);
    for (const n of d.nos) {
      expect(n.x).toBeGreaterThanOrEqual(0);
      expect(n.x).toBeLessThanOrEqual(TELAS.celular.w);
    }
  });

  it("na caixa alta onde nem todos cabem, mostra a região do foco em vez de cortar os dois lados", () => {
    const tela = { w: 607, h: 620 };
    const { d } = desenho(tela);
    const fora = d.nos.filter((n) => n.fora).map((n) => n.no.id);
    expect(fora).toContain("CHN");
    expect(fora).not.toContain("USA");
    expect(new Set(d.nos.filter((n) => n.fora).map((n) => n.fora))).toEqual(new Set(["direita"]));
  });

  it("no celular dá para afastar até caber o mundo; na tela larga, nunca sobra faixa vazia", () => {
    let cam = enquadrar(rede.nos, TELAS.celular, rede.foco);
    for (let i = 0; i < 8; i++) cam = aproximarEm(cam, TELAS.celular, 1 / 1.6);
    expect(paises.every((n) => estaNoQuadro(n, cam, TELAS.celular))).toBe(true);
    const larga = limitarCamera({ k: 0.1, x: 500, y: 500 }, TELAS.monitor);
    expect(larga.k).toBe(escalaDeCobertura(TELAS.monitor));
    expect(larga.x).toBeLessThanOrEqual(0);
  });

  it("aproximar mantém parado o ponto debaixo do cursor", () => {
    const cam = enquadrar(rede.nos, TELAS.pagina, rede.foco);
    const perto = aproximarEm(cam, TELAS.pagina, 2, 300, 260);
    expect((300 - perto.x) / perto.k).toBeCloseTo((300 - cam.x) / cam.k, 4);
    expect((260 - perto.y) / perto.k).toBeCloseTo((260 - cam.y) / cam.k, 4);
  });
});

describe("o mapa é calmo", () => {
  for (const [nome, tela] of Object.entries(TELAS)) {
    it(`${nome}: a mesma relação fica no mesmo lugar em Hoje, A, B e C`, () => {
      const lugar = new Map<string, string>();
      for (const v of VISTAS)
        for (const c of desenho(tela, v).d.curvas) {
          const m = pontoDaCurva(c.curva, 0.5);
          const chave = c.x.l.id;
          const aqui = `${Math.round(m.x / 6)},${Math.round(m.y / 6)}`;
          const antes = lugar.get(chave);
          // a seta encurta a ponta alguns pixels: o meio pode andar um pouco, a linha não troca de lado
          if (antes) {
            const [ax, ay] = antes.split(",").map(Number);
            const [bx, by] = aqui.split(",").map(Number);
            expect(Math.hypot(ax - bx, ay - by), chave).toBeLessThanOrEqual(1.5);
          } else lugar.set(chave, aqui);
        }
    });

    it(`${nome}: abrir o Brasil não tira nó, linha nem nome do lugar`, () => {
      const antes = desenho(tela).d;
      const depois = desenho(tela, "presente", "BRA").d;
      for (const n of antes.nos) {
        const m = depois.nos.find((x) => x.no.id === n.no.id)!;
        expect([m.x, m.y]).toEqual([n.x, n.y]);
        if (n.rotulo) expect(m.rotulo).toEqual(n.rotulo);
      }
      for (const c of antes.curvas) expect(depois.curvas.find((x) => x.x.l.id === c.x.l.id)!.curva).toEqual(c.curva);
      expect(depois.nos.filter((n) => n.no.especie === "interno")).toHaveLength(4);
    });

    it(`${nome}: nomes não se encavalam e nenhuma linha passa por cima de nó alheio`, () => {
      for (const [v, aberto] of [["presente", undefined], ["B", undefined], ["presente", "BRA"]] as [Vista, string | undefined][]) {
        const { d } = desenho(tela, v, aberto);
        const nomes = d.nos.filter((n) => n.rotulo && n.no.especie !== "interno");
        for (const [i, a] of nomes.entries()) for (const b of nomes.slice(i + 1)) expect(toca(caixa(a), caixa(b)), `${a.no.curto} e ${b.no.curto}`).toBe(false);
        for (const c of d.curvas)
          for (const n of d.nos) {
            if (n.no.id === c.x.l.de || n.no.id === c.x.l.para || n.fora || n.no.especie === "interno") continue;
            const perto = Math.min(...Array.from({ length: 41 }, (_, i) => pontoDaCurva(c.curva, i / 40)).map((p) => Math.hypot(p.x - n.x, p.y - n.y)));
            expect(perto, `${c.x.l.id} sobre ${n.no.curto}`).toBeGreaterThan(n.r);
          }
      }
    });
  }

  it("cada símbolo fica em cima da linha dele e nenhum cobre outro nem um nó", () => {
    const { d } = desenho(TELAS.pagina, "B");
    const ps = [...d.pilulas.values()];
    expect(ps.length).toBeGreaterThan(6);
    for (const [i, a] of ps.entries()) {
      for (const b of ps.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(18);
      const curva = d.curvas.find((c) => c.x.l.id === a.id)!.curva;
      const p = pontoDaCurva(curva, a.t);
      expect(Math.hypot(p.x - a.x, p.y - a.y)).toBeLessThan(0.01);
    }
  });

  it("o texto só abre nas linhas do que foi escolhido", () => {
    const sem = desenho(TELAS.pagina).d;
    expect([...sem.pilulas.values()].every((p) => !p.texto)).toBe(true);
    const com = desenho(TELAS.pagina, "presente", "BRA", (x) => x.l.de === "BRA" || x.l.para === "BRA").d;
    const abertas = [...com.pilulas.values()].filter((p) => p.texto).map((p) => p.id);
    expect(abertas.length).toBeGreaterThan(0);
    for (const id of abertas) {
      const l = rede.ligacoes.find((x) => x.id === id)!;
      expect([l.de, l.para]).toContain("BRA");
    }
  });
});

describe("durante um gesto", () => {
  it("nomes, símbolos e atores de dentro acompanham a câmera sem trocar de lado", () => {
    const { d, cam } = desenho(TELAS.pagina, "presente", "BRA");
    const outra = limitarCamera({ ...cam, x: cam.x - 40 }, TELAS.pagina);
    const andou = outra.x - cam.x;
    const segue = acompanhar(d, rede, outra, TELAS.pagina);
    const antes = d.nos.find((n) => n.no.id === "BRA")!;
    const depois = segue.nos.find((n) => n.no.id === "BRA")!;
    expect(depois.x - antes.x).toBeCloseTo(andou, 3);
    expect(depois.rotulo!.x - depois.x).toBeCloseTo(antes.rotulo!.x - antes.x, 3);
    expect(segue.nos.filter((n) => n.no.especie === "interno")).toHaveLength(4);
    expect(segue.dobras).toBe(d.dobras);
  });

  it("de perto, linha entre dois países fora do quadro some; a do que foi escolhido fica", () => {
    let cam = enquadrar(rede.nos, TELAS.pagina, rede.foco);
    const brasil = desenho(TELAS.pagina).d.nos.find((n) => n.no.id === "BRA")!;
    for (let i = 0; i < 4; i++) cam = aproximarEm(cam, TELAS.pagina, 1.6, brasil.x, brasil.y);
    const mundo = lugaresDoMundo(rede, cam, TELAS.pagina, {});
    const itens = ligacoesDaVista(rede, "presente");
    const ver = (ligado: (x: LigacaoNaVista) => boolean) => desenhar(mundo, itens, { vista: "presente", foco: "BRA", tela: TELAS.pagina, escolhidos: new Set(), ligado, comTexto: true }).curvas.map((c) => c.x.l.id);
    expect(ver(nada)).toContain("r-br-eua");
    expect(ver(nada)).not.toContain("r-eua-china");
    expect(ver((x) => x.l.id === "r-eua-china")).toContain("r-eua-china");
  });

  it("a marca de borda não fica embaixo dos controles", () => {
    const tela = TELAS.pagina;
    const reservado = [{ x0: tela.w - 58, y0: tela.h - 218, x1: tela.w, y1: tela.h }, { x0: 0, y0: tela.h - 58, x1: 160, y1: tela.h }];
    for (let volta = 0; volta < 12; volta++) {
      const cam = limitarCamera({ k: 5, x: -volta * 380, y: -volta * 150 }, tela);
      for (const n of lugaresDoMundo(rede, cam, tela, { reservado }).postos)
        if (n.fora) for (const c of reservado) expect(n.x > c.x0 && n.x < c.x1 && n.y > c.y0 && n.y < c.y1, `${n.no.curto} na volta ${volta}`).toBe(false);
    }
  });
});

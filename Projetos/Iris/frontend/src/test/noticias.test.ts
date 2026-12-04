import { afterEach, describe, expect, it, vi } from "vitest";
import { ErroApi } from "../services/api";
import { buscarNoticiasDoTema } from "../services/noticias";

function responder(status: number, corpo: unknown) {
  return vi.fn().mockResolvedValue(
    new Response(corpo === undefined ? null : JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } }),
  );
}

afterEach(() => vi.unstubAllGlobals());

const CONTEXTO = {
  entidades: ["russia", "ucrania"],
  palavras: ["guerra"],
  consulta: "(Rússia OR Russia) (Ucrânia OR Ukraine)",
  noticias: [
    {
      titulo: "Rússia lança drones contra Kiev",
      veiculo: "dw.com",
      url: "https://dw.com/x",
      publicada_em: "2026-12-04T10:00:00Z",
      idioma: "pt",
      origem: "rss",
      trecho: "Ataque atinge a capital.",
      origem_do_trecho: "feed",
      aderencia: 7,
    },
  ],
  falhas_de_fonte: [],
  buscado_em: "2026-12-04T12:00:00Z",
  do_cache: false,
};

describe("notícias sob demanda", () => {
  it("pede as notícias do tema com limite e janela", async () => {
    const f = responder(200, CONTEXTO);
    vi.stubGlobal("fetch", f);
    const contexto = await buscarNoticiasDoTema("Guerra entre Rússia e Ucrânia", { limite: 5, horas: 48 });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe("/news/context");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ tema: "Guerra entre Rússia e Ucrânia", limite: 5, horas: 48 });
    expect(contexto.noticias[0].titulo).toBe("Rússia lança drones contra Kiev");
  });

  it("usa 8 notícias das últimas 72 horas por padrão", async () => {
    const f = responder(200, CONTEXTO);
    vi.stubGlobal("fetch", f);
    await buscarNoticiasDoTema("Mercosul");
    expect(JSON.parse(f.mock.calls[0][1].body)).toMatchObject({ limite: 8, horas: 72 });
  });

  it("traduz erro de validação e servidor fora do ar", async () => {
    vi.stubGlobal("fetch", responder(422, { detail: "Tema curto demais.", code: "validation_error" }));
    expect(await buscarNoticiasDoTema("ab").catch((e) => e)).toMatchObject({ status: 422, codigo: "validation_error" });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const erro = await buscarNoticiasDoTema("Mercosul").catch((e) => e);
    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro.codigo).toBe("offline");
  });
});

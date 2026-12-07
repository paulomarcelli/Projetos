import { afterEach, describe, expect, it, vi } from "vitest";
import { autenticacao } from "../services/autenticacao";

afterEach(() => vi.restoreAllMocks());

describe("login sem servidor (prévia estática)", () => {
  it.each([404, 405, 501, 503])("status %i vira 'indisponível', nunca 'tente de novo'", async (status) => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status }));
    expect(await autenticacao.entrar({ email: "a@b.com", senha: "12345678" })).toEqual({ tipo: "indisponivel" });
  });
});

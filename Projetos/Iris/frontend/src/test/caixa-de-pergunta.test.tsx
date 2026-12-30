/* A caixa de pergunta: anexar um documento da base e o máximo por análise. */
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CaixaDePergunta, type DocumentoAnexado } from "../components/v3/CaixaDePergunta";
import * as api from "../services/api";

vi.mock("../services/api", async (original) => ({ ...(await original<typeof api>()), listarDocumentos: vi.fn() }));

const DOCS = Array.from({ length: 10 }, (_, i) => ({ id: `d${i}`, title: `Documento ${i}`, authors: [], original_filename: `d${i}.pdf` }));

function Caixa() {
  const [anexados, setAnexados] = useState<DocumentoAnexado[]>([]);
  return (
    <CaixaDePergunta
      valor=""
      aoMudar={() => {}}
      aoEnviar={() => {}}
      rotulo="Pergunta"
      placeholder="Escreva"
      anexados={anexados}
      aoAnexar={(d) => setAnexados((x) => [...x, d])}
      aoTirar={(id) => setAnexados((x) => x.filter((d) => d.id !== id))}
    />
  );
}

describe("Anexar da base", () => {
  beforeEach(() => {
    vi.mocked(api.listarDocumentos).mockResolvedValue({ items: DOCS, total: 10, limit: 20, offset: 0 } as never);
  });

  it("aceita até oito documentos, o máximo que a análise lê, e volta a aceitar quando um sai", async () => {
    render(<Caixa />);
    for (let i = 0; i < 8; i++) {
      fireEvent.click(await screen.findByRole("button", { name: "Usar documento da base" }));
      fireEvent.click(screen.getByRole("button", { name: `Documento ${i}` }));
    }
    expect(screen.getAllByRole("button", { name: /^Tirar / })).toHaveLength(8);
    expect(screen.queryByRole("button", { name: "Usar documento da base" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Tirar Documento 0" }));
    expect(screen.getByRole("button", { name: "Usar documento da base" })).toBeInTheDocument();
  });
});

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../app/App";
import { ProvedorDeNotificacoes } from "../app/provedores/ProvedorDeNotificacoes";
import { detectarIntencao, montarComplemento, SUGESTOES } from "../components/analysis/conversa/complementos";
import { Complemento } from "../components/analysis/conversa/Complemento";
import { Diagnostico } from "../components/analysis/conversa/resposta/Diagnostico";
import { Dinamicas } from "../components/analysis/conversa/resposta/Dinamicas";
import { Monitoramento } from "../components/analysis/conversa/resposta/Monitoramento";
import { Prospectiva } from "../components/analysis/conversa/resposta/Prospectiva";
import { ProvedorDoResultado } from "../components/analysis/investigacao/contexto";
import { montarDiagnostico, montarDinamicas } from "../components/analysis/investigacao/estrutura";
import { INVESTIGACAO_EXEMPLO as r } from "../previa/investigacao-exemplo";
import { armazenamentoLocal } from "../hooks/useArmazenamentoLocal";
import { ANO_ATUAL, deduzirAno, deduzirAtores, falaDoFuturo, prazoDoAno, reformular } from "../components/research/consulta/delimitacao";

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
  armazenamentoLocal.gravar(armazenamentoLocal.chaves.conversas, []);
  armazenamentoLocal.gravar(armazenamentoLocal.chaves.rascunhos, []);
});

describe("perguntas complementares", () => {
  it("reconhece o que a pessoa quer aprofundar", () => {
    for (const s of SUGESTOES) expect(detectarIntencao(s.texto)).toBe(s.intencao);
    expect(detectarIntencao("E a Rússia, entra nisso?")).toBe("livre");
  });

  it("monta cada complemento só com campos do resultado", () => {
    const brasil = montarComplemento(r, "brasil");
    expect(brasil.intencao === "brasil" && brasil.ator?.id).toBe("brasil");
    const indicadores = montarComplemento(r, "indicadores");
    expect(indicadores.intencao === "indicadores" && indicadores.sinais).toEqual(r.sinais);
    const historia = montarComplemento(r, "historia");
    expect(historia.intencao === "historia" && historia.eventos.every((e) => e.categoria === "observado")).toBe(true);
  });
});

describe("resposta da Iris", () => {
  const comResultado = (ui: React.ReactNode) => render(<ProvedorDoResultado r={r}>{ui}</ProvedorDoResultado>);

  it("diagnóstico: responde à pergunta e diz o que acontece, o problema central, por que importa e as implicações", () => {
    comResultado(<Diagnostico />);
    expect(screen.getByRole("heading", { name: "Diagnóstico estratégico" })).toBeInTheDocument();
    expect(screen.getByText(r.sintese)).toBeInTheDocument();
    for (const t of ["O que está acontecendo", "Problema estratégico central", "Por que importa", "Implicações para o futuro"])
      expect(screen.getByText(t)).toBeInTheDocument();
  });

  it("dinâmicas: narrativa única, sem seções separadas de atores ou fatores", () => {
    comResultado(<Dinamicas />);
    expect(screen.getByRole("heading", { name: "Dinâmicas geopolíticas" })).toBeInTheDocument();
    for (const t of ["Atores e interesses", "Atores estratégicos", "Fatores em jogo", "Fatores determinantes"])
      expect(screen.queryByRole("heading", { name: t })).not.toBeInTheDocument();
    expect(screen.getAllByRole("heading")).toHaveLength(1);
  });

  it("estrutura montada só com campos do resultado, sem trocar o tipo epistêmico de nenhuma afirmação", () => {
    const d = montarDiagnostico(r);
    const principal = r.incertezas.find((i) => i.id === r.principalIncerteza)!;
    expect(d.relevancia).toEqual(principal.porQue);
    // as implicações vêm das evidências e são leituras do analista (inferência), com a evidência de origem
    for (const a of d.implicacoes) {
      expect(a.tipo).toBe("inferencia");
      expect(r.evidencias.find((e) => e.id === a.evidencias![0])?.implicacao).toBe(a.texto);
    }
    // nas dinâmicas, cada afirmação de característica, relação ou estado atual mantém o tipo com que foi declarada
    const todas = montarDinamicas(r).flatMap((p) => p.afirmacoes);
    for (const rel of r.relacoes.filter((x) => x.presente)) {
      const achada = todas.find((a) => a.texto.endsWith(rel.presente!.texto));
      if (achada) expect(achada.tipo).toBe(rel.presente!.tipo);
    }
  });

  it("cenários: o núcleo, com um painel por futuro e tudo o que cada um precisa, sem probabilidade inventada", async () => {
    const u = userEvent.setup();
    comResultado(<Prospectiva gerando={false} aoVerNoMapa={() => {}} />);
    expect(screen.getByText(/não previsões/)).toBeInTheDocument();
    const abas = screen.getAllByRole("tab");
    expect(abas).toHaveLength(r.cenarios.length);
    expect(abas[0]).toHaveAttribute("aria-selected", "true");
    for (const t of [
      "Premissas",
      "Condições para se materializar",
      "O que favorece",
      "O que dificulta",
      "Riscos e incertezas",
      "O que obrigaria a rever este cenário",
    ])
      expect(screen.getByRole("heading", { name: t })).toBeInTheDocument();
    expect(screen.getByText("Probabilidade").parentElement).toHaveTextContent(/não há método nem dados/);
    await u.click(abas[2]);
    expect(abas[2]).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("article", { name: new RegExp(r.cenarios[2].nome) })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Comparação das trajetórias" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Premissas e variáveis críticas" })).toBeInTheDocument();
  });

  it("enquanto os cenários são gerados, mostra o lugar deles, sem conteúdo inventado", () => {
    comResultado(<Prospectiva gerando aoVerNoMapa={() => {}} />);
    expect(screen.getByText("Construindo os cenários prospectivos")).toBeInTheDocument();
    expect(screen.queryByText(r.cenarios[0].nome)).not.toBeInTheDocument();
  });

  it("monitoramento: cada sinal diz qual cenário fortalece ou enfraquece e por quê", () => {
    comResultado(<Monitoramento />);
    expect(screen.getByRole("heading", { name: "Indicadores e monitoramento" })).toBeInTheDocument();
    const s = r.sinais[0];
    expect(screen.getByText(s.sinal)).toBeInTheDocument();
    expect(screen.getByText(s.leitura)).toBeInTheDocument();
    expect(screen.getAllByText(/fortalece|enfraquece/).length).toBeGreaterThan(0);
    expect(screen.getByText(/A revisão automática depende do motor/)).toBeInTheDocument();
  });

  it("pergunta complementar fora do que o resultado cobre: diz que não foi processada", () => {
    comResultado(<Complemento intencao="livre" />);
    expect(screen.getByText(/Esta pergunta não foi processada/)).toBeInTheDocument();
  });
});

function Local() {
  return <p data-testid="local">{useLocation().pathname}</p>;
}

function montar(entrada: string) {
  return render(
    <MemoryRouter initialEntries={[entrada]}>
      <ProvedorDeNotificacoes>
        <App />
        <Local />
      </ProvedorDeNotificacoes>
    </MemoryRouter>,
  );
}

describe("delimitação: regras simples e explicáveis", () => {
  it("deduz o ano-limite só do que está escrito", () => {
    expect(deduzirAno(`O que pode mudar até ${ANO_ATUAL + 4}?`)).toBe(ANO_ATUAL + 4);
    expect(deduzirAno("Como a aliança pode evoluir na próxima década?")).toBe(ANO_ATUAL + 10);
    expect(deduzirAno("Que futuros nos próximos cinco anos?")).toBe(ANO_ATUAL + 5);
    expect(deduzirAno("O que aconteceu em 2020?")).toBeNull();
    expect(deduzirAno("Como a OTAN pode afetar a ordem regional?")).toBeNull();
  });

  it("deduz atores só de nomes próprios conhecidos, na ordem da pergunta", () => {
    expect(deduzirAtores("Como uma escalada entre China e Estados Unidos pode afetar o Brasil?")).toEqual(["China", "Estados Unidos", "Brasil"]);
    expect(deduzirAtores("Que futuros para a integração regional?")).toEqual([]);
  });

  it("reconhece pergunta sobre o futuro e reformula a que fala do presente", () => {
    expect(falaDoFuturo("Como está a eleição em Valdora?")).toBe(false);
    expect(falaDoFuturo("E se o porto fechar?")).toBe(true);
    expect(falaDoFuturo(`A aliança regional até ${ANO_ATUAL + 9}`)).toBe(true);
    const [a, b] = reformular("Como está a eleição em Valdora?");
    expect(a).toBe(`Como a eleição em Valdora pode evoluir até ${ANO_ATUAL + 4}?`);
    expect(b).toBe("Que futuros são possíveis para a eleição em Valdora nos próximos 5 anos?");
  });

  it("o ano escolhido vira o prazo mais próximo do contrato da conversa", () => {
    expect(prazoDoAno(ANO_ATUAL + 1)).toBe(1);
    expect(prazoDoAno(ANO_ATUAL + 9)).toBe(10);
    expect(prazoDoAno(ANO_ATUAL + 30)).toBe(25);
  });
});

describe("entrada estilo chat (D1/M1)", () => {
  it("só a saudação, a caixa em pílula e 3 exemplos; sem a linha do método, sem stepper nem painel lateral", async () => {
    montar("/app/nova");
    expect(screen.getByRole("heading", { level: 1, name: "O que vamos explorar com prospectiva?" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Sua pergunta sobre o futuro" })).toBeInTheDocument();
    expect(within(screen.getByRole("group", { name: "Exemplos de perguntas sobre o futuro" })).getAllByRole("button")).toHaveLength(3);
    expect(screen.queryByText(/Etapa 1 de 5/)).not.toBeInTheDocument();
    expect(screen.queryByText("A investigação até agora")).not.toBeInTheDocument();
    // a barra superior fica limpa: sem busca
    expect(within(screen.getAllByRole("banner")[0]).queryByRole("searchbox")).not.toBeInTheDocument();
    // sem documentos na base (aqui a API não responde), o "Anexar da base" não aparece
    expect(screen.queryByRole("button", { name: "Usar documento da base" })).not.toBeInTheDocument();
    // vazio, enviar fica desabilitado (45% + aria-disabled)
    expect(screen.getByRole("button", { name: "Enviar" })).toHaveAttribute("aria-disabled", "true");
    // sem a frase do método nem o "Como funciona?" no início (pedido do Paulo, 04/12/2026)
    expect(screen.queryByText(/da sua pergunta a 3 futuros/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Como funciona?" })).not.toBeInTheDocument();
  });

  it("Shift+Enter quebra a linha; Enter envia", async () => {
    const u = userEvent.setup();
    montar("/app/nova");
    const caixa = screen.getByRole("textbox", { name: "Sua pergunta sobre o futuro" });
    await u.type(caixa, "Como o Mercosul pode mudar{Shift>}{Enter}{/Shift}até 2035?");
    expect(caixa).toHaveValue("Como o Mercosul pode mudar\naté 2035?");
    await u.keyboard("{Enter}");
    expect(screen.getByRole("log", { name: "Conversa com a Iris" })).toHaveTextContent("Como o Mercosul pode mudar");
  });

  it("pergunta curta: a Iris pede um pouco mais, sem enviar", async () => {
    const u = userEvent.setup();
    montar("/app/nova");
    await u.type(screen.getByRole("textbox", { name: "Sua pergunta sobre o futuro" }), "Brasil?{Enter}");
    expect(screen.getByRole("alert")).toHaveTextContent(/um pouco mais/);
    expect(screen.queryByRole("log")).not.toBeInTheDocument();
  });

  it("a pergunta trazida da landing (?pergunta=) entra na caixa, sem ser enviada", () => {
    montar("/app?pergunta=Como%20a%20OTAN%20pode%20afetar%20a%20ordem%20regional%3F");
    expect(screen.getByRole("textbox", { name: "Sua pergunta sobre o futuro" })).toHaveValue("Como a OTAN pode afetar a ordem regional?");
    expect(JSON.parse(window.localStorage.getItem("iris:conversas:v1") ?? "[]")).toEqual([]);
  });
});

describe("conversa de delimitação (D2–D4)", () => {
  const ANO = ANO_ATUAL + 4;

  it("o que veio da pergunta é só sugestão: o aluno confirma cada campo; uma coisa por vez; chips só na última mensagem; cartão e gerar", async () => {
    // servidor sem a rota da conversa (404): a Iris diz que a conversa não está ligada
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 })));
    const u = userEvent.setup();
    montar("/app/nova");
    await u.type(screen.getByRole("textbox", { name: "Sua pergunta sobre o futuro" }), `Como uma escalada entre China e Estados Unidos pode afetar o Brasil até ${ANO}?{Enter}`);
    const log = screen.getByRole("log", { name: "Conversa com a Iris" });
    expect(log).toHaveAttribute("aria-live", "polite");
    expect(within(log).getByText(/sugestões tiradas da pergunta/)).toBeInTheDocument();
    // a região vem primeiro (nada aceito sozinho)
    expect(within(log).getByText(/Falta o recorte espacial/)).toBeInTheDocument();
    expect(within(log).queryByText(/Até quando você quer olhar/)).not.toBeInTheDocument();
    await u.click(within(log).getByRole("button", { name: "América do Sul" }));
    // atores: a sugestão aparece, mas nada foi gravado antes da confirmação
    let rascunhos = JSON.parse(window.localStorage.getItem("iris:rascunhos:v1") ?? "[]");
    expect(rascunhos[0]).toMatchObject({ recorte: "América do Sul" });
    expect(rascunhos[0].atores).toBeUndefined();
    expect(rascunhos[0].ano).toBeUndefined();
    await u.click(within(log).getByRole("button", { name: "Usar a sugestão: China, Estados Unidos, Brasil" }));
    // horizonte: a sugestão é o primeiro chip
    await u.click(within(log).getByRole("button", { name: `Usar a sugestão: ${ANO}` }));
    rascunhos = JSON.parse(window.localStorage.getItem("iris:rascunhos:v1") ?? "[]");
    expect(rascunhos[0]).toMatchObject({ recorte: "América do Sul", ano: ANO, atores: ["China", "Estados Unidos", "Brasil"], deduzidos: ["atores", "ano"] });
    expect(screen.getByText("Rascunho salvo neste navegador a cada resposta.")).toBeInTheDocument();
    // a pergunta respondida perde os chips; só a última tem respostas rápidas
    expect(within(log).getAllByRole("group", { name: /^Respostas rápidas/ })).toHaveLength(1);
    expect(within(log).getByRole("group", { name: "Respostas rápidas: objetivo" })).toBeInTheDocument();
    await u.click(within(log).getByRole("button", { name: "Pular" }));
    const resumo = screen.getByRole("region", { name: "Resumo da delimitação" });
    expect(resumo).toHaveTextContent("América do Sul");
    expect(resumo).toHaveTextContent(String(ANO));
    expect(resumo).toHaveTextContent("sugerido pela pergunta");
    // atores como tags
    expect(within(within(resumo).getByRole("list", { name: "Atores principais" })).getAllByRole("listitem").map((x) => x.textContent)).toEqual(["China", "Estados Unidos", "Brasil"]);
    expect(within(resumo).getAllByRole("button", { name: /^Editar/ })).toHaveLength(4);
    await u.click(within(resumo).getByRole("button", { name: /Gerar análise prospectiva/ }));
    expect(screen.getByTestId("local")).toHaveTextContent(/^\/app\/conversas\//);
    // P2: fora da prévia não há motor, e a Iris não inventa resultado
    expect(await screen.findByText(/não vou inventar um resultado/)).toBeInTheDocument();
    const salvas = JSON.parse(window.localStorage.getItem("iris:conversas:v1") ?? "[]");
    expect(salvas[0]).toMatchObject({ horizonte: prazoDoAno(ANO), delimitacao: { recorte: "América do Sul", atores: ["China", "Estados Unidos", "Brasil"], ano: ANO } });
  });

  it("sem prazo na pergunta: horizonte em chips; aceita intervalo escrito; Pular nos opcionais", async () => {
    const u = userEvent.setup();
    montar("/app/nova");
    await u.type(screen.getByRole("textbox", { name: "Sua pergunta sobre o futuro" }), "Que futuros são possíveis para a integração regional?{Enter}");
    await u.click(screen.getByRole("button", { name: "Global" }));
    expect(screen.getByText(/Quem são os atores principais/)).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Pular" }));
    const horizonte = screen.getByRole("group", { name: "Respostas rápidas: horizonte" });
    expect(within(horizonte).getAllByRole("button").map((b) => b.textContent)).toEqual([...[1, 4, 9].map((n) => String(ANO_ATUAL + n)), "Outro ano ou intervalo", "Pular"]);
    await u.click(within(horizonte).getByRole("button", { name: "Outro ano ou intervalo" }));
    await u.type(screen.getByRole("textbox", { name: "Resposta: horizonte" }), `${ANO_ATUAL}–${ANO_ATUAL + 9}{Enter}`);
    await u.type(screen.getByRole("textbox", { name: "Resposta: objetivo" }), "Preparar um seminário{Enter}");
    const resumo = screen.getByRole("region", { name: "Resumo da delimitação" });
    expect(resumo).toHaveTextContent(`${ANO_ATUAL}–${ANO_ATUAL + 9}`);
    expect(resumo).toHaveTextContent("Preparar um seminário");
    await u.click(within(resumo).getByRole("button", { name: /Gerar análise prospectiva/ }));
    const salvas = JSON.parse(window.localStorage.getItem("iris:conversas:v1") ?? "[]");
    expect(salvas[0].delimitacao).toMatchObject({ recorte: "Global", inicio: ANO_ATUAL, ano: ANO_ATUAL + 9 });
  });

  it("horizonte inválido é recusado com erro claro", async () => {
    const u = userEvent.setup();
    montar("/app/nova");
    await u.type(screen.getByRole("textbox", { name: "Sua pergunta sobre o futuro" }), "Que futuros são possíveis para a integração regional?{Enter}");
    await u.click(screen.getByRole("button", { name: "Global" }));
    await u.click(screen.getByRole("button", { name: "Pular" }));
    await u.type(screen.getByRole("textbox", { name: "Resposta: horizonte" }), `${ANO_ATUAL + 9}–${ANO_ATUAL + 1}{Enter}`);
    expect(screen.getByRole("alert")).toHaveTextContent(/ano depois de|intervalo/);
    expect(screen.getByRole("group", { name: "Respostas rápidas: horizonte" })).toBeInTheDocument();
  });

  it("tudo é opcional: pulando os quatro campos, dá para gerar, e nada é inventado", async () => {
    const u = userEvent.setup();
    montar("/app/nova");
    await u.type(screen.getByRole("textbox", { name: "Sua pergunta sobre o futuro" }), "Que futuros são possíveis para a integração regional?{Enter}");
    for (let i = 0; i < 4; i++) await u.click(screen.getByRole("button", { name: "Pular" }));
    const resumo = screen.getByRole("region", { name: "Resumo da delimitação" });
    await u.click(within(resumo).getByRole("button", { name: /Gerar análise prospectiva/ }));
    const salvas = JSON.parse(window.localStorage.getItem("iris:conversas:v1") ?? "[]");
    expect(salvas[0].horizonte).toBeUndefined();
    expect(salvas[0].delimitacao?.recorte).toBeUndefined();
    expect(salvas[0].delimitacao?.ano).toBeUndefined();
  });

  it("a sugestão pode ser trocada: o aluno escreve outro valor", async () => {
    const u = userEvent.setup();
    montar("/app/nova");
    await u.type(screen.getByRole("textbox", { name: "Sua pergunta sobre o futuro" }), `Como o Mercosul pode mudar na América do Sul até ${ANO}?{Enter}`);
    // a região também foi sugerida pela pergunta
    expect(screen.getByRole("button", { name: "Usar a sugestão: América do Sul" })).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Brasil" }));
    await u.type(screen.getByRole("textbox", { name: "Resposta: atores" }), "Mercosul, Argentina, movimentos sociais{Enter}");
    expect(screen.getByText(/Até quando você quer olhar/)).toBeInTheDocument();
    await u.type(screen.getByRole("textbox", { name: "Resposta: horizonte" }), `${ANO + 6}{Enter}`);
    await u.click(screen.getByRole("button", { name: "Pular" }));
    const resumo = screen.getByRole("region", { name: "Resumo da delimitação" });
    expect(resumo).toHaveTextContent("Brasil");
    expect(resumo).toHaveTextContent(String(ANO + 6));
    expect(resumo).not.toHaveTextContent("sugerido pela pergunta");
    expect(within(resumo).getByRole("list", { name: "Atores principais" })).toHaveTextContent("movimentos sociais");
  });

  it("validação: pergunta sobre o presente vira mensagem da Iris com 2 reformulações, sem erro nem bloqueio", async () => {
    const u = userEvent.setup();
    montar("/app/nova");
    await u.type(screen.getByRole("textbox", { name: "Sua pergunta sobre o futuro" }), "Como está a eleição em Valdora?{Enter}");
    expect(screen.getByText(/Essa pergunta é sobre o presente/)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    const grupo = screen.getByRole("group", { name: "Reformulações sugeridas" });
    expect(within(grupo).getAllByRole("button")).toHaveLength(2);
    expect(within(screen.getByRole("log")).getByRole("link", { name: "Base de conhecimento" })).toHaveAttribute("href", "/app/base-cientifica");
    await u.click(within(grupo).getAllByRole("button")[0]);
    expect(screen.getByRole("log")).toHaveTextContent(`Como a eleição em Valdora pode evoluir até ${ANO}?`);
    expect(screen.getByText(/Falta o recorte/)).toBeInTheDocument();
  });

  it("Editar no cartão salva na linha (Enter) e Esc cancela; a região pode ficar vazia", async () => {
    const u = userEvent.setup();
    montar("/app/nova");
    await u.type(screen.getByRole("textbox", { name: "Sua pergunta sobre o futuro" }), `Como a China pode mudar a ordem regional até ${ANO}?{Enter}`);
    await u.click(screen.getByRole("button", { name: "Global" }));
    for (let i = 0; i < 3; i++) await u.click(screen.getByRole("button", { name: "Pular" }));
    const resumo = screen.getByRole("region", { name: "Resumo da delimitação" });
    await u.click(within(resumo).getByRole("button", { name: "Editar região" }));
    const campo = within(resumo).getByRole("textbox", { name: "Região: novo valor" });
    await u.clear(campo);
    await u.type(campo, "Ásia-Pacífico{Enter}");
    expect(resumo).toHaveTextContent("Ásia-Pacífico");
    await u.click(within(resumo).getByRole("button", { name: "Editar horizonte" }));
    const h = within(resumo).getByRole("textbox", { name: "Horizonte: novo valor" });
    await u.type(h, `${ANO_ATUAL}–${ANO + 2}{Enter}`);
    expect(resumo).toHaveTextContent(`${ANO_ATUAL}–${ANO + 2}`);
    await u.click(within(resumo).getByRole("button", { name: "Editar objetivo" }));
    await u.type(within(resumo).getByRole("textbox", { name: "Objetivo: novo valor" }), "não vale{Escape}");
    expect(resumo).not.toHaveTextContent("não vale");
    await u.click(within(resumo).getByRole("button", { name: "Editar região" }));
    await u.clear(within(resumo).getByRole("textbox", { name: "Região: novo valor" }));
    await u.keyboard("{Enter}");
    expect(resumo).not.toHaveTextContent("Ásia-Pacífico");
  });

  it("o rascunho entra nos Recentes do menu (marcado como rascunho e ativo); o endereço antigo retoma a conversa", async () => {
    const u = userEvent.setup();
    const { unmount } = montar("/app/nova");
    await u.type(screen.getByRole("textbox", { name: "Sua pergunta sobre o futuro" }), `Como a OTAN pode afetar a ordem regional até ${ANO}?{Enter}`);
    await u.click(screen.getByRole("button", { name: "Brasil" }));
    const recentes = screen.getByRole("region", { name: "Recentes" });
    const item = within(recentes).getByRole("link", { name: /Como a OTAN pode afetar a ordem regional.*\(rascunho\)/ });
    expect(item).toHaveAttribute("aria-current", "page");
    expect(item).toHaveTextContent("rascunho");
    const id = JSON.parse(window.localStorage.getItem("iris:rascunhos:v1") ?? "[]")[0].id;
    unmount();
    montar(`/app/investigacoes?rascunho=${id}`);
    expect(screen.getByTestId("local")).toHaveTextContent(/^\/app\/nova$/);
    const log = screen.getByRole("log");
    expect(log).toHaveTextContent("Como a OTAN pode afetar a ordem regional");
    // retoma de onde parou: a região já foi respondida; a próxima são os atores, com a sugestão da pergunta
    expect(within(log).getByRole("group", { name: "Respostas rápidas: atores" })).toBeInTheDocument();
    expect(within(log).getByRole("button", { name: "Usar a sugestão: OTAN" })).toBeInTheDocument();
  });
});

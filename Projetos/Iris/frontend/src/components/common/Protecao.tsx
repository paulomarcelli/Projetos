/**
 * Rede de proteção: se uma parte da tela quebra, ou o arquivo dela não baixa, o lugar dela diz o que houve e o resto continua
 * de pé. Sem isso, o React tira a Iris inteira da tela. Trocar de página limpa o erro.
 *
 * Com `nome`, protege um bloco ("O mapa de relações"); sem ele, a tela toda.
 */
import { RotateCw } from "lucide-react";
import { Component, type ReactNode } from "react";
import { useLocation } from "react-router";
import { AvisoV3, EstadoV3 } from "../v3/primitivos";

/** O que cada navegador diz quando um pedaço do app não chega: caiu a rede, ou uma versão nova tirou o arquivo do ar. */
const NAO_BAIXOU = /dynamically imported module|importing a module script|unable to preload/i;

function Quebrou({ erro, nome }: { erro: Error; nome?: string }) {
  const rede = NAO_BAIXOU.test(erro.message);
  const texto = (
    <>
      <p className="m-0">
        {rede
          ? "A conexão falhou ou saiu uma versão nova da Iris. Recarregue a página para continuar."
          : `Houve um erro ao montar ${nome ? "esta parte" : "esta tela"}. Suas conversas e análises continuam salvas.`}
      </p>
      {!rede && (
        <details className="mt-3 v3-legenda">
          <summary className="v3-link w-fit cursor-pointer">Dados técnicos</summary>
          <p className="m-0 pt-2 v3-dados text-v3-texto-3 [overflow-wrap:anywhere]">{`${erro.name}: ${erro.message}`}</p>
        </details>
      )}
    </>
  );
  const recarregar = (
    <button type="button" className="v3-botao v3-botao-secundario v3-botao-pequeno" onClick={() => window.location.reload()}>
      <RotateCw size={14} aria-hidden="true" />
      Recarregar a página
    </button>
  );
  if (!nome)
    return (
      <EstadoV3 tipo="erro" titulo="Esta tela não abriu" nivel={1} acao={recarregar}>
        {texto}
      </EstadoV3>
    );
  return (
    <AvisoV3 tipo="erro" titulo={`${nome} não abriu`}>
      {texto}
      <div className="pt-3">{recarregar}</div>
    </AvisoV3>
  );
}

class Rede extends Component<{ endereco: string; nome?: string; children: ReactNode }, { erro: Error | null }> {
  state = { erro: null as Error | null };
  static getDerivedStateFromError(e: unknown) {
    return { erro: e instanceof Error ? e : new Error(String(e)) };
  }
  componentDidUpdate(antes: { endereco: string }) {
    if (this.state.erro && antes.endereco !== this.props.endereco) this.setState({ erro: null });
  }
  render() {
    return this.state.erro ? <Quebrou erro={this.state.erro} nome={this.props.nome} /> : this.props.children;
  }
}

export function Protecao({ nome, children }: { nome?: string; children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <Rede endereco={pathname} nome={nome}>
      {children}
    </Rede>
  );
}

/**
 * "Seus dados" (Figma 58:2; LGPD, art. 18): baixar o que a Iris guarda da conta e apagar a conta. Apagar é o botão mais
 * quieto da página, e a confirmação toma o lugar dele, com o foco em "Cancelar".
 */
import { Download, Loader2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { Segmentado } from "../../components/ui/segmentado";
import { ROTAS } from "../../config/rotas";
import { esquecerAPessoa } from "../../hooks/useArmazenamentoLocal";
import { autenticacao, situacao } from "../../services/autenticacao";
import { baixarArquivo } from "../../utils/baixarArquivo";

const ARQUIVO = "iris-meus-dados.json";
const NAO_APAGOU = "Não deu para apagar agora. A sua conta continua igual. Tente de novo.";
const SEM_RESPOSTA = "O servidor não respondeu. Confira a conexão e tente de novo.";

/** Durante a espera, o botão guarda o foco e não aceita um segundo toque. */
function Botao({ indo, rotuloIndo, tipo, onClick, children }: { indo: boolean; rotuloIndo: string; tipo: "secundario" | "perigo"; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className={`v3-botao v3-botao-${tipo} v3-botao-pequeno`} aria-disabled={indo || undefined} onClick={() => !indo && onClick()}>
      {indo ? (
        <>
          <Loader2 size={16} aria-hidden="true" className="v3-gira" />
          {rotuloIndo}
        </>
      ) : (
        children
      )}
    </button>
  );
}

const Erro = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="m-0 v3-legenda text-v3-erro">
    {children}
  </p>
);

export function SeusDados({ aoPerderSessao }: { aoPerderSessao: () => void }) {
  const [baixando, setBaixando] = useState<"" | "indo" | "pronto" | "erro">("");
  const [confirmando, setConfirmando] = useState(false);
  const abrir = useRef<HTMLButtonElement>(null);
  const cancelou = useRef(false);
  useEffect(() => {
    if (!confirmando && cancelou.current) abrir.current?.focus();
  }, [confirmando]);

  const baixar = async () => {
    setBaixando("indo");
    const dados = await autenticacao.meusDados();
    if (dados) baixarArquivo(ARQUIVO, dados);
    setBaixando(dados ? "pronto" : "erro");
  };

  return (
    <div className="flex w-full flex-col items-start">
      <div className="flex flex-wrap gap-1">
        <Botao tipo="secundario" indo={baixando === "indo"} rotuloIndo="Preparando…" onClick={() => void baixar()}>
          <Download size={16} aria-hidden="true" />
          Baixar meus dados
        </Botao>
        {!confirmando && (
          <button ref={abrir} type="button" className="v3-botao v3-botao-fantasma v3-botao-pequeno text-v3-texto-2" onClick={() => setConfirmando(true)}>
            Apagar a conta
          </button>
        )}
      </div>
      {/* sempre na página: o leitor de tela só anuncia uma região que já existia */}
      <p role="status" className="m-0 mt-2 v3-legenda text-v3-texto-2 empty:mt-0">
        {baixando === "pronto" && `Arquivo baixado: ${ARQUIVO}.`}
      </p>
      {baixando === "erro" && <Erro>Não deu para baixar agora. Tente de novo.</Erro>}
      {confirmando && (
        <Confirmacao
          aoPerderSessao={aoPerderSessao}
          aoCancelar={() => {
            cancelou.current = true;
            setConfirmando(false);
          }}
        />
      )}
    </div>
  );
}

function Confirmacao({ aoCancelar, aoPerderSessao }: { aoCancelar: () => void; aoPerderSessao: () => void }) {
  const navegar = useNavigate();
  const [documentos, setDocumentos] = useState<"ficam" | "saem">("ficam");
  const [indo, setIndo] = useState(false);
  const [erro, setErro] = useState("");
  const cancelar = useRef<HTMLButtonElement>(null);
  useEffect(() => cancelar.current?.focus(), []);

  const apagar = async () => {
    setIndo(true);
    setErro("");
    const r = await autenticacao.apagarConta({ documentos: documentos === "saem" });
    if (r.tipo === "ok") {
      esquecerAPessoa();
      return navegar(ROTAS.entrar, { replace: true, state: { contaApagada: true } });
    }
    // só diz que a conta continua depois de ver que ela continua
    const s = await situacao();
    if (s && !s.usuario) return aoPerderSessao();
    setIndo(false);
    setErro(s ? NAO_APAGOU : SEM_RESPOSTA);
  };

  return (
    <div
      role="group"
      aria-label="Apagar a conta"
      className="v3-entra mt-4 flex w-full max-w-[32rem] flex-col items-start gap-5 rounded-v3-painel border border-v3-linha-forte bg-v3-superficie p-5"
      onKeyDown={(e) => e.key === "Escape" && !indo && aoCancelar()}
    >
      <div className="flex flex-col gap-1">
        <p className="m-0 v3-corpo font-medium text-v3-texto">Apagar a conta?</p>
        <p className="m-0 v3-legenda text-v3-texto-2">Somem a conta, as sessões abertas e as suas análises. Não tem volta.</p>
      </div>
      <div className="flex max-w-full flex-col items-start gap-2">
        <p className="m-0 v3-legenda font-medium text-v3-texto">Documentos que você enviou</p>
        <Segmentado<"ficam" | "saem">
          rotulo="Documentos que você enviou"
          valor={documentos}
          onMudar={(v) => !indo && setDocumentos(v)}
          classe="v3-escolha"
          opcoes={[
            { id: "ficam", conteudo: "Ficam no acervo" },
            { id: "saem", conteudo: "Apagar também" },
          ]}
        />
        <p className="m-0 v3-legenda text-v3-texto-2">{documentos === "ficam" ? "Ficam sem o seu nome." : "Saem do acervo para todo mundo."}</p>
      </div>
      <div className="flex flex-col items-start gap-2">
        {erro && <Erro>{erro}</Erro>}
        <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
          <Botao tipo="perigo" indo={indo} rotuloIndo="Apagando…" onClick={() => void apagar()}>
            Apagar de vez
          </Botao>
          <button ref={cancelar} type="button" className="v3-botao v3-botao-fantasma v3-botao-pequeno" aria-disabled={indo || undefined} onClick={() => !indo && aoCancelar()}>
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}

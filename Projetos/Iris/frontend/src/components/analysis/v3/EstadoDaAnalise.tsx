/**
 * O que mostrar enquanto a análise do servidor não está pronta (useInvestigacao fora da prévia): carregando, ainda em
 * geração (com a próxima conferência e "Conferir agora"), não encontrada, sem motor no servidor, base sem evidência,
 * falha e erro de consulta. Design system v3 §25; Figma página 08.
 */
import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { EstadoV3 } from "../../v3/primitivos";
import type { EstadoDaInvestigacao } from "../investigacao/hooks/useInvestigacao";

const HORA = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });

export const TEXTO_NAO_ENCONTRADA =
  "Este endereço não corresponde a nenhuma das suas análises. O link pode estar incompleto, a análise foi removida ou pertence a outra pessoa.";
export const TEXTO_SEM_MOTOR =
  "Ainda não há investigações processadas: o motor de investigação não está ligado no servidor. Quando estiver, cada resultado terá um endereço próprio como este.";

/** Em quanto tempo, em palavras curtas ("em 8 s", "em 1 min"). Lido uma vez por consulta, sem contagem regressiva. */
function emQuanto(ms: number) {
  const s = Math.max(1, Math.round(ms / 1000));
  return s < 60 ? `em ${s} s` : `em ${Math.round(s / 60)} min`;
}

/**
 * Estados que não são "pronto". `acaoAusente` é o link de volta das páginas (no chat não há). `compacto`: dentro de
 * uma mensagem da conversa, sem moldura nem grafismo.
 */
export function EstadoDaAnalise({
  estado,
  compacto = false,
  nivel,
  acaoAusente,
}: {
  estado: Exclude<EstadoDaInvestigacao, { tipo: "pronto" }>;
  compacto?: boolean;
  nivel?: 1;
  acaoAusente?: ReactNode;
}) {
  const moldura = !compacto;
  switch (estado.tipo) {
    case "carregando":
      return <EstadoV3 tipo="carregando" titulo="Abrindo a análise" moldura={false} />;
    case "gerando": {
      const comeco = estado.criadaEm ? new Date(estado.criadaEm) : null;
      return (
        <div role="status" className={`flex flex-col items-start gap-3 ${moldura ? "rounded-[14px] border border-dashed border-v3-linha-forte p-6 sm:p-8" : ""}`} data-estado="gerando">
          <span className="inline-flex items-center gap-2 v3-legenda text-v3-texto-3">
            <Loader2 size={16} className="v3-gira" aria-hidden="true" />
            Gerando no servidor
          </span>
          {nivel === 1 ? <h1 className="m-0 v3-subtitulo text-v3-texto">A análise ainda está sendo gerada</h1> : <p className="m-0 v3-subtitulo text-v3-texto">A análise ainda está sendo gerada</p>}
          <p className="m-0 max-w-[60ch] v3-corpo text-v3-texto-2">
            O servidor está montando a conjuntura, os atores e os cenários{comeco && !Number.isNaN(comeco.getTime()) ? `, desde as ${HORA.format(comeco)}` : ""}. Costuma levar
            alguns minutos. Ela abre sozinha quando ficar pronta.
          </p>
          <p className="m-0 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button type="button" className="v3-botao v3-botao-secundario v3-botao-pequeno" onClick={estado.conferirAgora}>
              Conferir agora
            </button>
            <span className="v3-legenda text-v3-texto-3">Próxima conferência {emQuanto(estado.proximaEm - Date.now())}; o intervalo cresce até 1 min.</span>
          </p>
        </div>
      );
    }
    case "ausente":
      return (
        <EstadoV3 titulo="Análise não encontrada" nivel={nivel} moldura={moldura} grafismo={moldura} acao={acaoAusente}>
          {TEXTO_NAO_ENCONTRADA}
        </EstadoV3>
      );
    case "sem-motor":
      return (
        <EstadoV3 titulo="Investigação não encontrada" nivel={nivel} moldura={moldura} grafismo={moldura} acao={acaoAusente}>
          {TEXTO_SEM_MOTOR}
        </EstadoV3>
      );
    case "insuficiente":
      return (
        <EstadoV3 titulo="A base não tem evidência sobre esta pergunta" nivel={nivel} moldura={moldura} grafismo={moldura} acao={acaoAusente}>
          O servidor procurou fontes sobre os atores e o recorte pedidos e não achou nenhuma, então não gerou a análise (nenhum modelo foi chamado). Amplie a base ou
          ajuste a delimitação e pergunte de novo.
        </EstadoV3>
      );
    case "falhou":
      return (
        <EstadoV3 tipo="erro" titulo="A análise não terminou" nivel={nivel} moldura={moldura} acao={acaoAusente}>
          {estado.mensagem} Para gerar outra, faça a pergunta de novo.
        </EstadoV3>
      );
    case "erro":
      return (
        <EstadoV3
          tipo="erro"
          titulo="Não foi possível abrir a análise agora"
          nivel={nivel}
          moldura={moldura}
          acao={
            <button type="button" className="v3-botao v3-botao-secundario v3-botao-pequeno" onClick={estado.tentarDeNovo}>
              Tentar de novo
            </button>
          }
        >
          {estado.mensagem}
        </EstadoV3>
      );
  }
}

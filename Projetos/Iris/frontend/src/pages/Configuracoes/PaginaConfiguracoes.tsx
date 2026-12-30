/**
 * Configurações (design-system-v3 §35): cada escolha vale na hora, e a própria página é a prévia. Tudo fica neste
 * navegador (store/preferencias.ts), menos a conta. Nenhuma linha abre, então não há divisória; o estado do sistema é a
 * exceção: uma frase, com o detalhe para quem quiser.
 */
import { ChevronDown, ChevronRight, RotateCw } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { CabecalhoDePagina } from "../../components/layout/CabecalhoDePagina";
import { Segmentado } from "../../components/ui/segmentado";
import { MARCA } from "../../config/marca";
import { ROTAS } from "../../config/rotas";
import { useDados } from "../../hooks/useDados";
import { prontidao } from "../../services/api";
import { autenticacao, situacao, type Situacao } from "../../services/autenticacao";
import {
  ajustarMenu,
  escolherMovimento,
  escolherTema,
  escolherTexto,
  TAMANHOS,
  usePreferencias,
  type PreferenciaMovimento,
  type PreferenciaTema,
  type TamanhoTexto,
} from "../../store/preferencias";
import { SeusDados } from "./SeusDados";

function Grupo({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-7">
      <h2 id={id} className="m-0 v3-secao text-v3-texto">
        {titulo}
      </h2>
      {children}
    </section>
  );
}

/** O nome à esquerda e a escolha à direita, sempre na mesma coluna; no celular, a escolha fica embaixo do nome. */
function Linha({ titulo, apoio, children }: { titulo: string; apoio?: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-10 gap-y-2.5 md:grid-cols-[18rem_minmax(0,1fr)]">
      <div className="flex flex-col md:pt-1.5">
        <h3 className="m-0 v3-corpo font-medium text-v3-texto">{titulo}</h3>
        {apoio && <p className="m-0 max-w-[40ch] v3-legenda text-v3-texto-2">{apoio}</p>}
      </div>
      <div className="flex min-w-0 flex-col items-start justify-center">{children}</div>
    </div>
  );
}

function LinkDaLinha({ para, children }: { para: string; children: ReactNode }) {
  return (
    <Link to={para} className="inline-flex min-h-11 items-center gap-1 v3-link v3-corpo md:min-h-9">
      {children}
      <ChevronRight size={16} aria-hidden="true" />
    </Link>
  );
}

// ------------------------------------------------------------------ estado do sistema (/health/ready)

const NOMES: Record<string, string> = { database: "Banco de dados", pgvector: "Busca por significado", llm: "Modelo de linguagem" };
const ESTADOS: Record<string, { texto: string; ponto: string }> = {
  ok: { texto: "Funcionando", ponto: "bg-v3-sucesso" },
  configured: { texto: "Ligado", ponto: "bg-v3-sucesso" },
  unavailable: { texto: "Fora do ar", ponto: "bg-v3-erro" },
  missing: { texto: "Falta instalar: rode as migrações", ponto: "bg-v3-erro" },
  not_configured: { texto: "Desligado", ponto: "border border-v3-texto-3" },
  previa: { texto: "Sem servidor nesta prévia", ponto: "border border-v3-texto-3" },
};
const estadoDe = (v: string) => ESTADOS[v] ?? { texto: v, ponto: "border border-v3-texto-3" };

/** A pior notícia primeiro: é a que muda o que a pessoa pode fazer. */
function resumoDoSistema(itens: [string, string][]): { texto: string; ponto: string } {
  const quais = (...v: string[]) => itens.filter(([, x]) => v.includes(x)).map(([k]) => (NOMES[k] ?? k).toLowerCase());
  const falhas = quais("unavailable", "missing");
  if (falhas.length) return { texto: `Com problema: ${falhas.join(", ")}`, ponto: ESTADOS.unavailable.ponto };
  if (quais("previa").length) return ESTADOS.previa;
  const desligados = quais("not_configured");
  if (desligados.length) return { texto: `Desligado: ${desligados.join(", ")}`, ponto: ESTADOS.not_configured.ponto };
  return { texto: "Tudo funcionando", ponto: ESTADOS.ok.ponto };
}

function Situado({ texto, ponto }: { texto: string; ponto: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden="true" className={`inline-block size-2 shrink-0 rounded-full ${ponto}`} />
      {texto}
    </span>
  );
}

function EstadoDoSistema() {
  const { estado, recarregar } = useDados(prontidao, []);
  if (estado.tipo === "carregando") return <p className="m-0 v3-corpo text-v3-texto-3">Verificando…</p>;
  const itens = estado.tipo === "ok" ? Object.entries({ ...estado.dados.checks, ...estado.dados.optional }) : [];
  return (
    <details className="v3-expansivel w-full max-w-[26rem]">
      <summary className="inline-flex min-h-11 items-center gap-2 rounded-[10px] v3-corpo text-v3-texto md:min-h-9">
        <Situado {...(estado.tipo === "erro" ? { texto: "O servidor não respondeu", ponto: ESTADOS.unavailable.ponto } : resumoDoSistema(itens))} />
        <ChevronDown size={18} aria-hidden="true" className="v3-seta shrink-0 text-v3-texto-3" />
      </summary>
      <div className="flex flex-col items-start gap-3 pt-2">
        {estado.tipo === "erro" ? (
          <p className="m-0 v3-legenda text-v3-texto-2">{estado.erro.message}</p>
        ) : (
          <dl className="m-0 grid w-full grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-1.5 v3-legenda">
            {itens.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-v3-texto-2">{NOMES[k] ?? k}</dt>
                <dd className="m-0 text-v3-texto">
                  <Situado {...estadoDe(v)} />
                </dd>
              </div>
            ))}
          </dl>
        )}
        <button type="button" className="v3-botao v3-botao-secundario v3-botao-pequeno" onClick={recarregar}>
          <RotateCw size={14} aria-hidden="true" />
          Verificar de novo
        </button>
      </div>
    </details>
  );
}

// ------------------------------------------------------------------ página

export function PaginaConfiguracoes() {
  const { tema, texto, movimento, menu } = usePreferencias();
  const conta = useConta();
  return (
    <>
      <CabecalhoDePagina titulo="Configurações">As escolhas valem na hora e ficam salvas neste navegador.</CabecalhoDePagina>
      <div className="flex max-w-[56rem] flex-col gap-14">
        <Grupo id="grupo-leitura" titulo="Aparência e leitura">
          <Linha titulo="Tema" apoio="A impressão e o PDF saem sempre no claro.">
            <Segmentado<PreferenciaTema>
              rotulo="Tema"
              valor={tema}
              onMudar={(t) => escolherTema(t)}
              classe="v3-escolha"
              opcoes={[
                { id: "claro", conteudo: "Claro" },
                { id: "escuro", conteudo: "Escuro" },
                { id: "sistema", conteudo: "Do aparelho" },
              ]}
            />
          </Linha>
          <Linha titulo="Tamanho do texto" apoio="Só o texto cresce. Ícones e mapa ficam iguais.">
            <Segmentado<TamanhoTexto> rotulo="Tamanho do texto" valor={texto} onMudar={escolherTexto} classe="v3-escolha" opcoes={TAMANHOS.map((t) => ({ id: t.id, conteudo: t.rotulo }))} />
          </Linha>
          <Linha titulo="Movimento">
            <Segmentado<PreferenciaMovimento>
              rotulo="Movimento"
              valor={movimento}
              onMudar={escolherMovimento}
              classe="v3-escolha"
              opcoes={[
                { id: "sistema", conteudo: "Do aparelho" },
                { id: "reduzido", conteudo: "Sempre reduzido" },
              ]}
            />
          </Linha>
          <Linha titulo="Menu lateral" apoio="Em telas largas.">
            <Segmentado<"aberto" | "icones">
              rotulo="Menu lateral"
              valor={menu.recolhido ? "icones" : "aberto"}
              onMudar={(v) => ajustarMenu({ recolhido: v === "icones" })}
              classe="v3-escolha"
              opcoes={[
                { id: "aberto", conteudo: "Aberto" },
                { id: "icones", conteudo: "Só os ícones" },
              ]}
            />
          </Linha>
        </Grupo>
        <Grupo id="grupo-conta" titulo="Conta e acervo">
          <Linha titulo="Conta">
            <ContaAtual estado={conta.estado} />
          </Linha>
          {conta.estado.tipo === "pronto" && conta.estado.s?.usuario && (
            <Linha titulo="Seus dados" apoio="A conta, as análises e a lista dos documentos que você enviou.">
              <SeusDados aoPerderSessao={conta.conferir} />
            </Linha>
          )}
          <Linha titulo="Acervo" apoio="Os documentos da base e o envio de arquivos.">
            <LinkDaLinha para={ROTAS.acervo}>Gerenciar acervo</LinkDaLinha>
          </Linha>
        </Grupo>
        <Grupo id="grupo-sobre" titulo="Sobre a Iris">
          <div className="-mt-3 flex flex-col gap-1">
            <p className="m-0 max-w-[60ch] v3-corpo text-v3-texto-2">{MARCA.conceito}</p>
            <div className="flex flex-wrap gap-x-7">
              <LinkDaLinha para={ROTAS.ajuda}>Ajuda e metodologia</LinkDaLinha>
              <LinkDaLinha para={ROTAS.designSystem}>Sistema de design</LinkDaLinha>
            </div>
          </div>
          <Linha titulo="Estado do sistema">
            <EstadoDoSistema />
          </Linha>
        </Grupo>
      </div>
    </>
  );
}

type EstadoDaConta = { tipo: "carregando" } | { tipo: "pronto"; s: Situacao | null };

/** A sessão de agora (GET /auth/eu). `conferir` pergunta de novo, sem apagar o que está na tela. */
function useConta() {
  const [estado, setEstado] = useState<EstadoDaConta>({ tipo: "carregando" });
  const conferir = useCallback(() => {
    let vivo = true;
    void situacao().then((s) => vivo && setEstado({ tipo: "pronto", s }));
    return () => {
      vivo = false;
    };
  }, []);
  useEffect(conferir, [conferir]);
  return { estado, conferir };
}

/**
 * Quem entrou e o botão de sair; sem sessão, o link para entrar; sem servidor, diz isso. Nada inventado: o nome e o
 * e-mail vêm do servidor.
 */
function ContaAtual({ estado }: { estado: EstadoDaConta }) {
  const navegar = useNavigate();
  const [saindo, setSaindo] = useState(false);
  const [erro, setErro] = useState("");
  if (estado.tipo === "carregando") return <p className="m-0 v3-corpo text-v3-texto-3">Verificando…</p>;
  const u = estado.s?.usuario;
  if (!estado.s)
    return <p className="m-0 v3-corpo text-v3-texto-2">Não foi possível falar com o servidor agora. Rascunhos e conversas continuam neste navegador.</p>;
  if (!u)
    return (
      <p className="m-0 v3-corpo text-v3-texto-2">
        Você não entrou numa conta.{" "}
        <Link to={ROTAS.entrar} className="v3-link">
          Entrar
        </Link>
      </p>
    );
  const sair = async () => {
    setSaindo(true);
    setErro("");
    const r = await autenticacao.sair();
    setSaindo(false);
    if (r.tipo === "ok") return navegar(ROTAS.entrar);
    setErro("Não foi possível sair agora. Tente de novo.");
  };
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <p className="m-0 flex min-w-0 flex-col v3-legenda">
        <span className="v3-corpo text-v3-texto">{u.nome}</span>
        <span className="break-all text-v3-texto-2">{u.email}</span>
      </p>
      <button type="button" className="v3-botao v3-botao-secundario v3-botao-pequeno" onClick={sair} disabled={saindo}>
        {saindo ? "Saindo…" : "Sair"}
      </button>
      {erro && (
        <p role="alert" className="m-0 w-full v3-legenda text-v3-erro">
          {erro}
        </p>
      )}
    </div>
  );
}

export default PaginaConfiguracoes;

import { ChevronDown, FileText, FileUp, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Link } from "react-router";
import { enviarDocumento, ErroApi } from "../../../services/api";
import { type MetadadosUpload, type RespostaUpload } from "../../../types/api";
import { tamanho, tituloDoDocumento } from "../../../utils/formatadores";
import { ROTAS } from "../../../config/rotas";
import { SeletorNativo } from "../../ui/native-select";
import { AvisoV3 } from "../../v3/primitivos";
import { LICENCAS, TIPOS } from "./documento";

/** Formatos aceitos pelo servidor (ingestion/validation.py). */
const EXTENSOES = [".pdf", ".epub", ".html", ".htm", ".txt", ".md", ".srt", ".vtt"];

/** `dica` é o exemplo dentro do campo. */
const CAMPOS: { campo: keyof MetadadosUpload; rotulo: string; dica?: string; tipo?: string; largo?: boolean }[] = [
  { campo: "title", rotulo: "Título", largo: true },
  { campo: "authors", rotulo: "Autores, separados por ponto e vírgula", dica: "Silva, Ana; Pérez, José", largo: true },
  { campo: "publication_year", rotulo: "Ano de publicação", tipo: "number" },
  { campo: "language", rotulo: "Idioma", dica: "pt, en, es" },
  { campo: "journal", rotulo: "Periódico" },
  { campo: "publisher", rotulo: "Editora" },
  { campo: "institution", rotulo: "Instituição" },
  { campo: "doi", rotulo: "DOI", dica: "10.1234/abc" },
  { campo: "event_date", rotulo: "Data do fato", dica: "2026, 2026-10 ou 2026-10-25" },
  { campo: "publication_date", rotulo: "Data da publicação", dica: "2026, 2026-10 ou 2026-10-25" },
  { campo: "source_url", rotulo: "Endereço do arquivo na internet", tipo: "url", largo: true },
];

/** O que dizer do documento que acabou de chegar. */
function desfecho(d: RespostaUpload): { tipo: "erro" | "informacao" | "alerta" | "sucesso"; titulo: string } {
  if (d.status === "failed") return { tipo: "erro", titulo: "O arquivo chegou, mas o processamento falhou" };
  if (d.duplicate) return { tipo: "informacao", titulo: "Este arquivo já estava no acervo" };
  if (d.review_status === "quarentena") return { tipo: "alerta", titulo: "Em quarentena até a licença ser confirmada" };
  return { tipo: "sucesso", titulo: "Documento processado" };
}

/** Envio com progresso real. Uma coisa por vez: primeiro o arquivo; origem e licença só aparecem com ele escolhido. São
 *  obrigatórias, e a validação definitiva é sempre a do servidor. */
export function EnvioDeDocumento({ aoConcluir }: { aoConcluir: (doc: RespostaUpload) => void }) {
  const id = useId();
  const entrada = useRef<HTMLInputElement>(null);
  const cancelador = useRef<AbortController | null>(null);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [arrastando, setArrastando] = useState(false);
  const [metadados, setMetadados] = useState<MetadadosUpload>({});
  const [progresso, setProgresso] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<RespostaUpload | null>(null);
  const [faltando, setFaltando] = useState<Set<string>>(new Set());
  const licenca = metadados.license ?? "";
  const mudar = (campo: keyof MetadadosUpload, valor: string) => {
    setMetadados((m) => ({ ...m, [campo]: valor }));
    setFaltando((f) => {
      if (!f.has(campo)) return f;
      const novo = new Set(f);
      novo.delete(campo);
      return novo;
    });
  };

  const escolher = (f: File | undefined | null) => {
    setResultado(null);
    setErro(null);
    if (!f) return;
    const nome = f.name.toLowerCase();
    if (!EXTENSOES.some((ext) => nome.endsWith(ext))) {
      setErro("Formatos aceitos: PDF, EPUB, HTML, TXT, MD, SRT ou VTT.");
      return;
    }
    if (f.size === 0) {
      setErro("O arquivo está vazio.");
      return;
    }
    setArquivo(f);
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!arquivo) return;
    const sem = [
      ["origin", "a origem", !metadados.origin?.trim()],
      ["license", "a licença", !licenca],
      ["license_name", "o nome da licença aberta", licenca === "licenca_aberta" && !metadados.license_name?.trim()],
    ].filter(([, , falta]) => falta) as [string, string, true][];
    if (sem.length) {
      setFaltando(new Set(sem.map(([campo]) => campo)));
      setErro(`Falta preencher ${new Intl.ListFormat("pt-BR").format(sem.map(([, nome]) => nome))}.`);
      document.getElementById(`${id}-${sem[0][0]}`)?.focus();
      return;
    }
    setErro(null);
    setProgresso(0);
    cancelador.current = new AbortController();
    try {
      const enviados = licenca === "licenca_aberta" ? metadados : { ...metadados, license_name: undefined };
      const doc = await enviarDocumento(arquivo, enviados, setProgresso, cancelador.current.signal);
      setResultado(doc);
      setArquivo(null);
      setMetadados({});
      if (entrada.current) entrada.current.value = "";
      aoConcluir(doc);
    } catch (falha) {
      setErro(falha instanceof ErroApi ? falha.message : "Não foi possível enviar o arquivo.");
    } finally {
      setProgresso(null);
      cancelador.current = null;
    }
  };

  const enviando = progresso !== null;
  const rotulo = "mb-1 block v3-legenda text-v3-texto-2";
  const fim = resultado && desfecho(resultado);

  return (
    <form onSubmit={enviar} noValidate className="flex max-w-[45rem] flex-col gap-5">
      <div className="relative">
        <label
          htmlFor={`${id}-arquivo`}
          onDragOver={(e) => {
            e.preventDefault();
            setArrastando(true);
          }}
          onDragLeave={() => setArrastando(false)}
          onDrop={(e) => {
            e.preventDefault();
            setArrastando(false);
            escolher(e.dataTransfer.files?.[0]);
          }}
          className={`flex cursor-pointer rounded-[14px] border border-dashed transition-colors duration-150 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-v3-foco ${
            arquivo ? "items-center gap-3 py-3 pr-16 pl-4" : "flex-col items-center gap-1.5 px-5 py-9 text-center"
          } ${arrastando ? "border-v3-acao bg-v3-acao-suave" : "border-v3-linha-campo hover:bg-v3-recuo"}`}
        >
          {arquivo ? (
            <>
              <FileText size={20} strokeWidth={1.6} aria-hidden="true" className="shrink-0 text-v3-texto-2" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="v3-corpo font-medium text-v3-texto [overflow-wrap:anywhere]">{arquivo.name}</span>
                <span className="v3-legenda text-v3-texto-3">
                  <span>{tamanho(arquivo.size)}</span>
                  {!enviando && <span className="text-v3-acao"> · Trocar o arquivo</span>}
                </span>
              </span>
            </>
          ) : (
            <>
              <FileUp size={24} strokeWidth={1.5} aria-hidden="true" className="mb-1.5 text-v3-texto-2" />
              <span className="v3-corpo font-medium text-v3-texto">
                <span className="pointer-coarse:hidden">Arraste um arquivo aqui ou clique para escolher</span>
                <span className="hidden pointer-coarse:inline">Escolher um arquivo</span>
              </span>
              <span className="v3-legenda text-v3-texto-2">Só o que não depende de direito autoral: domínio público, documento oficial ou licença aberta.</span>
              <span className="v3-legenda text-v3-texto-3">PDF, EPUB, HTML, TXT, MD, SRT ou VTT. Um PDF escaneado entra, mas a Iris não lê texto em imagem.</span>
            </>
          )}
          <input
            ref={entrada}
            id={`${id}-arquivo`}
            type="file"
            accept={EXTENSOES.join(",")}
            className="sr-only"
            disabled={enviando}
            onChange={(e) => escolher(e.target.files?.[0])}
          />
        </label>
        {arquivo && !enviando && (
          <button
            type="button"
            className="absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center rounded-[10px] text-v3-texto-2 hover:bg-v3-recuo hover:text-v3-texto"
            aria-label="Desistir deste arquivo"
            onClick={() => {
              setArquivo(null);
              setErro(null);
              if (entrada.current) entrada.current.value = "";
            }}
          >
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      {arquivo && (
        <>
          <fieldset aria-label="Sobre o documento" className="m-0 grid min-w-0 gap-4 border-0 p-0 sm:grid-cols-2 [&_.hz-seletor]:w-full" disabled={enviando}>
            <div className="sm:col-span-2">
              <label htmlFor={`${id}-origin`} className={rotulo}>
                Origem (obrigatória)
              </label>
              <input
                id={`${id}-origin`}
                type="text"
                className="v3-campo"
                required
                placeholder="Link, ou fundo e caixa do arquivo"
                aria-invalid={faltando.has("origin") || undefined}
                value={metadados.origin ?? ""}
                onChange={(e) => mudar("origin", e.target.value)}
              />
            </div>
            <div>
              <label htmlFor={`${id}-license`} className={rotulo}>
                Licença (obrigatória)
              </label>
              <SeletorNativo id={`${id}-license`} required aria-invalid={faltando.has("license") || undefined} value={licenca} onChange={(e) => mudar("license", e.target.value)}>
                <option value="">Escolha…</option>
                {Object.entries(LICENCAS).map(([valor, nome]) => (
                  <option key={valor} value={valor}>
                    {nome}
                  </option>
                ))}
              </SeletorNativo>
            </div>
            <div>
              <label htmlFor={`${id}-item_type`} className={rotulo}>
                Tipo
              </label>
              <SeletorNativo id={`${id}-item_type`} value={metadados.item_type ?? ""} onChange={(e) => mudar("item_type", e.target.value)}>
                <option value="">Não informar</option>
                {Object.entries(TIPOS).map(([valor, nome]) => (
                  <option key={valor} value={valor}>
                    {nome}
                  </option>
                ))}
              </SeletorNativo>
            </div>
            {licenca === "licenca_aberta" && (
              <div className="sm:col-span-2">
                <label htmlFor={`${id}-license_name`} className={rotulo}>
                  Qual licença aberta (obrigatória)
                </label>
                <input
                  id={`${id}-license_name`}
                  type="text"
                  className="v3-campo"
                  required
                  maxLength={60}
                  placeholder="CC BY 4.0"
                  aria-invalid={faltando.has("license_name") || undefined}
                  value={metadados.license_name ?? ""}
                  onChange={(e) => mudar("license_name", e.target.value)}
                />
              </div>
            )}
            {licenca === "nao_sei" && (
              <p role="status" className="m-0 v3-legenda text-v3-atencao sm:col-span-2">
                Sem a licença, o documento fica em quarentena: não entra na busca até um administrador confirmar que ele pode ser usado.
              </p>
            )}
          </fieldset>

          <details className="v3-expansivel">
            <summary className="flex min-h-11 w-fit items-center gap-2 v3-legenda text-v3-texto-2 hover:text-v3-texto">
              Dados bibliográficos e datas (opcional)
              <ChevronDown size={16} aria-hidden="true" className="v3-seta" />
            </summary>
            <div className="grid gap-4 pt-2 sm:grid-cols-2">
              <p className="m-0 v3-legenda text-v3-texto-3 sm:col-span-2">A Iris lê estes dados no arquivo quando eles existem. O que você preencher vale mais.</p>
              {CAMPOS.map((c) => (
                <div key={c.campo} className={c.largo ? "sm:col-span-2" : undefined}>
                  <label htmlFor={`${id}-${c.campo}`} className={rotulo}>
                    {c.rotulo}
                  </label>
                  <input
                    id={`${id}-${c.campo}`}
                    type={c.tipo ?? "text"}
                    inputMode={c.tipo === "number" ? "numeric" : undefined}
                    className="v3-campo"
                    placeholder={c.dica}
                    value={metadados[c.campo] ?? ""}
                    disabled={enviando}
                    onChange={(e) => mudar(c.campo, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </details>
        </>
      )}

      {enviando && (
        <div className="flex flex-col gap-1.5" role="status" aria-live="polite">
          <div className="h-1 overflow-hidden rounded-full bg-v3-recuo">
            <div className="h-full origin-left bg-v3-acao transition-transform duration-200 ease-linear" style={{ transform: `scaleX(${progresso ?? 0})` }} />
          </div>
          <p className="m-0 v3-legenda text-v3-texto-3">{progresso < 1 ? `Enviando… ${Math.round(progresso * 100)}%` : "Conferindo o arquivo, tirando o texto e lendo os dados…"}</p>
        </div>
      )}

      {erro && (
        <AvisoV3 tipo="erro" titulo="O documento não foi enviado">
          {erro}
        </AvisoV3>
      )}

      {fim && !enviando && (
        <AvisoV3 tipo={fim.tipo} titulo={fim.titulo}>
          <Link to={ROTAS.acervoDocumento(resultado.id)} className="v3-link [overflow-wrap:anywhere]">
            {tituloDoDocumento(resultado).texto}
          </Link>
        </AvisoV3>
      )}

      {arquivo && (
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="v3-botao v3-botao-primario" disabled={enviando}>
            {enviando ? "Processando…" : "Enviar documento"}
          </button>
          {enviando && (
            <button type="button" className="v3-botao v3-botao-fantasma" onClick={() => cancelador.current?.abort()}>
              Cancelar
            </button>
          )}
        </div>
      )}
    </form>
  );
}

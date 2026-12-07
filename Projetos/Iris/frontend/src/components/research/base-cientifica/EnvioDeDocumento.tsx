import { FileUp, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Link } from "react-router";
import { enviarDocumento, ErroApi } from "../../../services/api";
import { type MetadadosUpload, type RespostaUpload } from "../../../types/api";
import { tamanho, tituloDoDocumento } from "../../../utils/formatadores";
import { Aviso } from "../../common/Aviso";
import { useNotificar } from "../../../app/provedores/ProvedorDeNotificacoes";
import { ROTAS } from "../../../config/rotas";
import { SeletorNativo } from "../../ui/native-select";

/** Formatos aceitos pelo servidor (ingestion/validation.py). */
const EXTENSOES = [".pdf", ".epub", ".html", ".htm", ".txt", ".md", ".srt", ".vtt"];

/** Licenças aceitas no acervo: só o que não depende de direito autoral. "Não sei" fica em quarentena. */
const LICENCAS: { valor: string; rotulo: string }[] = [
  { valor: "dominio_publico", rotulo: "Domínio público" },
  { valor: "documento_oficial", rotulo: "Documento oficial (governo ou organização internacional)" },
  { valor: "licenca_aberta", rotulo: "Licença aberta" },
  { valor: "nao_sei", rotulo: "Não sei" },
];

const TIPOS: { valor: string; rotulo: string }[] = [
  { valor: "documento_oficial", rotulo: "Documento oficial" },
  { valor: "tratado", rotulo: "Tratado" },
  { valor: "discurso", rotulo: "Discurso" },
  { valor: "relatorio", rotulo: "Relatório" },
  { valor: "artigo", rotulo: "Artigo" },
  { valor: "livro", rotulo: "Livro" },
  { valor: "historia", rotulo: "História" },
  { valor: "depoimento", rotulo: "Depoimento" },
  { valor: "transcricao", rotulo: "Transcrição" },
  { valor: "arquivo_de_jornal", rotulo: "Arquivo de jornal" },
  { valor: "outro", rotulo: "Outro" },
];

const CAMPOS: { campo: keyof MetadadosUpload; rotulo: string; dica?: string; tipo?: string; largo?: boolean }[] = [
  { campo: "title", rotulo: "Título", largo: true },
  { campo: "authors", rotulo: "Autores", dica: "Separe com ponto e vírgula: Silva, Ana; Pérez, José", largo: true },
  { campo: "publication_year", rotulo: "Ano de publicação", tipo: "number" },
  { campo: "language", rotulo: "Idioma", dica: "pt, en, es…" },
  { campo: "journal", rotulo: "Periódico" },
  { campo: "publisher", rotulo: "Editora" },
  { campo: "institution", rotulo: "Instituição" },
  { campo: "doi", rotulo: "DOI", dica: "10.xxxx/…" },
  { campo: "event_date", rotulo: "Data do fato", dica: "AAAA, AAAA-MM ou AAAA-MM-DD" },
  { campo: "publication_date", rotulo: "Data da publicação", dica: "AAAA, AAAA-MM ou AAAA-MM-DD" },
  { campo: "source_url", rotulo: "URL do arquivo", tipo: "url", largo: true },
];

/** Envio de documento do acervo com progresso real. Origem e licença são obrigatórias; a validação
 *  definitiva é sempre a do servidor. */
export function EnvioDeDocumento({ aoConcluir }: { aoConcluir: (doc: RespostaUpload) => void }) {
  const id = useId();
  const notificar = useNotificar();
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
    if (!arquivo) {
      setErro("Escolha um arquivo para enviar.");
      entrada.current?.focus();
      return;
    }
    const sem = new Set<string>();
    if (!metadados.origin?.trim()) sem.add("origin");
    if (!licenca) sem.add("license");
    if (licenca === "licenca_aberta" && !metadados.license_name?.trim()) sem.add("license_name");
    if (sem.size) {
      setFaltando(sem);
      setErro("Preencha a origem e a licença do documento (com o nome da licença aberta, se for o caso).");
      document.getElementById(`${id}-${[...sem][0]}`)?.focus();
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
      if (doc.duplicate) notificar("info", "Este arquivo já estava no acervo; nada novo foi gravado.");
      else if (doc.review_status === "quarentena")
        notificar("info", "Documento recebido. Fica em quarentena até um administrador confirmar a licença.");
      else if (doc.status === "failed") notificar("erro", "O documento foi recebido, mas o processamento falhou.");
      else notificar("sucesso", "Documento recebido e processado.");
      aoConcluir(doc);
    } catch (falha) {
      setErro(falha instanceof ErroApi ? falha.message : "Não foi possível enviar o arquivo.");
    } finally {
      setProgresso(null);
      cancelador.current = null;
    }
  };

  const enviando = progresso !== null;

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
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
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[10px] border border-dashed px-4 py-8 text-center transition-colors duration-150 ${
          arrastando ? "border-v3-acao bg-v3-acao-suave" : "border-v3-linha-forte hover:border-v3-texto-3 hover:bg-v3-recuo"
        }`}
      >
        <FileUp size={22} strokeWidth={1.5} aria-hidden="true" className={arrastando ? "text-v3-acao" : "text-v3-texto-3"} />
        <span className="v3-corpo text-v3-texto">
          {arquivo ? "Trocar o arquivo" : "Arraste um arquivo aqui ou clique para escolher"}
        </span>
        <span className="v3-legenda text-v3-texto-3">
          PDF, EPUB, HTML, TXT, MD ou legendas (SRT, VTT). PDFs escaneados são aceitos, mas sem OCR o texto não é extraído.
        </span>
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

      {arquivo && (
        <div className="flex items-center gap-3 rounded-[10px] border border-v3-linha bg-v3-recuo px-3 py-2">
          <span className="min-w-0 flex-1">
            <span className="block truncate v3-corpo text-v3-texto" title={arquivo.name}>
              {arquivo.name}
            </span>
            <span className="v3-dados v3-legenda text-v3-texto-3">{tamanho(arquivo.size)}</span>
          </span>
          {!enviando && (
            <button type="button" className="v3-botao v3-botao-fantasma v3-botao-pequeno px-2" aria-label="Remover arquivo escolhido" onClick={() => setArquivo(null)}>
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      <fieldset className="flex min-w-0 flex-col gap-3 [&_.hz-seletor]:w-full sm:[&_.hz-seletor]:w-full" disabled={enviando}>
        <legend className="mb-2 v3-legenda text-v3-texto-2">
          O acervo aceita só documentos sem direitos autorais: domínio público, documentos oficiais ou com licença aberta.
        </legend>
        <div>
          <label htmlFor={`${id}-origin`} className="mb-1 block v3-legenda text-v3-texto-2">
            Origem (obrigatório)
          </label>
          <input
            id={`${id}-origin`}
            type="text"
            className="v3-campo"
            required
            aria-invalid={faltando.has("origin") || undefined}
            aria-describedby={`${id}-origin-dica`}
            value={metadados.origin ?? ""}
            onChange={(e) => mudar("origin", e.target.value)}
          />
          <p id={`${id}-origin-dica`} className="mt-1 v3-legenda text-v3-texto-3">
            Link de onde veio ou uma referência (ex.: Arquivo Nacional, fundo X, caixa 3).
          </p>
        </div>
        <div>
          <label htmlFor={`${id}-license`} className="mb-1 block v3-legenda text-v3-texto-2">
            Licença (obrigatório)
          </label>
          <SeletorNativo
            id={`${id}-license`}
            required
            aria-invalid={faltando.has("license") || undefined}
            value={licenca}
            onChange={(e) => mudar("license", e.target.value)}
          >
            <option value="">Escolha…</option>
            {LICENCAS.map((l) => (
              <option key={l.valor} value={l.valor}>
                {l.rotulo}
              </option>
            ))}
          </SeletorNativo>
        </div>
        {licenca === "licenca_aberta" && (
          <div>
            <label htmlFor={`${id}-license_name`} className="mb-1 block v3-legenda text-v3-texto-2">
              Qual licença aberta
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
        <div>
          <label htmlFor={`${id}-item_type`} className="mb-1 block v3-legenda text-v3-texto-2">
            Tipo
          </label>
          <SeletorNativo id={`${id}-item_type`} value={metadados.item_type ?? ""} onChange={(e) => mudar("item_type", e.target.value)}>
            <option value="">Não informar</option>
            {TIPOS.map((t) => (
              <option key={t.valor} value={t.valor}>
                {t.rotulo}
              </option>
            ))}
          </SeletorNativo>
        </div>
        {licenca === "nao_sei" && (
          <div>
            <Aviso tom="atencao">
              Sem a licença, o documento fica em quarentena: não entra na busca até um administrador confirmar que ele pode ser usado.
            </Aviso>
          </div>
        )}
      </fieldset>

      <details className="group rounded-[10px] border border-v3-linha">
        <summary className="cursor-pointer list-none px-3 py-2.5 v3-legenda text-v3-texto-2 select-none hover:text-v3-texto">
          <span className="inline-block w-4 transition-transform duration-150 group-open:rotate-90" aria-hidden="true">›</span>
          Dados bibliográficos e datas (opcional) — têm prioridade sobre os do arquivo
        </summary>
        <div className="grid gap-3 border-t border-v3-linha p-3 sm:grid-cols-2">
          {CAMPOS.map((c) => (
            <div key={c.campo} className={c.largo ? "sm:col-span-2" : undefined}>
              <label htmlFor={`${id}-${c.campo}`} className="mb-1 block v3-legenda text-v3-texto-2">
                {c.rotulo}
              </label>
              <input
                id={`${id}-${c.campo}`}
                type={c.tipo ?? "text"}
                inputMode={c.tipo === "number" ? "numeric" : undefined}
                className="v3-campo"
                value={metadados[c.campo] ?? ""}
                disabled={enviando}
                aria-describedby={c.dica ? `${id}-${c.campo}-dica` : undefined}
                onChange={(e) => mudar(c.campo, e.target.value)}
              />
              {c.dica && (
                <p id={`${id}-${c.campo}-dica`} className="mt-1 v3-legenda text-v3-texto-3">
                  {c.dica}
                </p>
              )}
            </div>
          ))}
        </div>
      </details>

      {enviando && (
        <div className="flex flex-col gap-1.5" role="status" aria-live="polite">
          <div className="h-1 overflow-hidden rounded-full bg-v3-recuo">
            <div className="h-full origin-left bg-v3-acao transition-transform duration-200 ease-linear" style={{ transform: `scaleX(${progresso ?? 0})` }} />
          </div>
          <p className="v3-legenda text-v3-texto-3">
            {progresso !== null && progresso < 1
              ? `Enviando… ${Math.round((progresso ?? 0) * 100)}%`
              : "Validando, extraindo o texto e lendo os metadados…"}
          </p>
        </div>
      )}

      {erro && (
        <div className="v3-entra">
          <Aviso tom="erro" titulo="Envio recusado">
            {erro}
          </Aviso>
        </div>
      )}

      {resultado && !enviando && (
        <div className="v3-entra">
        <Aviso tom={resultado.status === "failed" ? "erro" : resultado.duplicate ? "neutro" : "sucesso"}>
          {resultado.duplicate
            ? "Já estava no acervo: "
            : resultado.status === "failed"
              ? "Recebido, mas falhou: "
              : resultado.review_status === "quarentena"
                ? "Em quarentena (aguarda a revisão da licença): "
                : "Processado: "}
          <Link to={ROTAS.acervoDocumento(resultado.id)} className="v3-link [overflow-wrap:anywhere]">
            {tituloDoDocumento(resultado).texto}
          </Link>
        </Aviso>
        </div>
      )}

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
    </form>
  );
}

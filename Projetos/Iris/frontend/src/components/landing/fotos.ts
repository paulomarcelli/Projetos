/**
 * Fotografias da landing (v7, design-system-v3 §29). Todas de acervos abertos (Wikimedia Commons), com licença que
 * permite uso com crédito; a lista completa, com o link de cada uma, está em docs/creditos-imagens.md. Os arquivos
 * são WebP em três larguras, em public/imagens/landing/ (recortados só por redimensionamento).
 * Nenhuma foto mostra pessoa identificável em destaque.
 */
import { BASE_PUBLICA } from "../../config/env";

export interface Foto {
  arquivo: string;
  larguras: number[];
  /** proporção largura/altura do arquivo (evita salto de layout) */
  proporcao: number;
  alt: string;
  legenda: string;
  autor: string;
  licenca: string;
  licencaUrl: string;
  pagina: string;
}

const base = `${BASE_PUBLICA}imagens/landing/`;
export const srcDe = (f: Foto, w: number) => `${base}${f.arquivo}-${w}.webp`;
export const srcsetDe = (f: Foto) => f.larguras.map((w) => `${srcDe(f, w)} ${w}w`).join(", ");

export const FOTOS = {
  assembleia: {
    arquivo: "assembleia",
    larguras: [768, 1280, 1920],
    proporcao: 1.5,
    alt: "O salão da Assembleia Geral das Nações Unidas visto do fundo, com as delegações nas fileiras de mesas voltadas para a tribuna e o emblema da ONU ao alto.",
    legenda: "Salão da Assembleia Geral das Nações Unidas, Nova York.",
    autor: "Basil D Soufi",
    licenca: "CC BY-SA 3.0",
    licencaUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    pagina: "https://commons.wikimedia.org/w/index.php?curid=15465435",
  },
  bandeiras: {
    arquivo: "bandeiras",
    larguras: [640, 1024, 1600],
    proporcao: 4 / 3,
    alt: "Uma fileira longa de mastros com bandeiras de vários países num gramado, diante do Palácio das Nações, em Genebra.",
    legenda: "Bandeiras diante do Palácio das Nações, Genebra.",
    autor: "Benoît Prieur",
    licenca: "CC0",
    licencaUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    pagina: "https://commons.wikimedia.org/w/index.php?curid=68395952",
  },
  porto: {
    arquivo: "porto",
    larguras: [640, 1024, 1600],
    proporcao: 4 / 3,
    alt: "Pátio de contêineres e guindastes de cais no porto de Yangshan, em Xangai.",
    legenda: "Porto de Yangshan, Xangai.",
    autor: "Reb42",
    licenca: "CC BY 3.0",
    licencaUrl: "https://creativecommons.org/licenses/by/3.0/",
    pagina: "https://commons.wikimedia.org/w/index.php?curid=8893647",
  },
  mapa: {
    arquivo: "mapa-americas",
    larguras: [640, 1024, 1600],
    proporcao: 1600 / 1336,
    alt: "Mapa antigo das Américas, colorido à mão, com o título em latim numa cartela e navios desenhados no oceano.",
    legenda: "Americae sive novi orbis nova descriptio, mapa de Abraham Ortelius no atlas Theatrum Orbis Terrarum.",
    autor: "Biblioteca Pública de Boston (maps.bpl.org)",
    licenca: "CC BY 2.0",
    licencaUrl: "https://creativecommons.org/licenses/by/2.0/",
    pagina: "https://commons.wikimedia.org/w/index.php?curid=27807511",
  },
  itamaraty: {
    arquivo: "itamaraty",
    larguras: [640, 1024, 1600],
    proporcao: 1600 / 1143,
    alt: "Os arcos de concreto e a fachada de vidro do Palácio Itamaraty, em Brasília, com uma planta tropical em primeiro plano.",
    legenda: "Palácio Itamaraty, Brasília, sede do Ministério das Relações Exteriores. Projeto de Oscar Niemeyer.",
    autor: "Jorge Luiz Castro",
    licenca: "CC BY-SA 4.0",
    licencaUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    pagina: "https://commons.wikimedia.org/w/index.php?curid=123580903",
  },
  conselho: {
    arquivo: "conselho",
    larguras: [768, 1280, 1920],
    proporcao: 1.25,
    alt: "A sala do Conselho de Segurança das Nações Unidas, vazia, com a mesa em ferradura e o painel mural ao fundo.",
    legenda: "Sala do Conselho de Segurança das Nações Unidas, Nova York.",
    autor: "Jdforrester",
    licenca: "CC BY 4.0",
    licencaUrl: "https://creativecommons.org/licenses/by/4.0/",
    pagina: "https://commons.wikimedia.org/w/index.php?curid=153727366",
  },
} satisfies Record<string, Foto>;

export const TODAS_AS_FOTOS: Foto[] = Object.values(FOTOS);

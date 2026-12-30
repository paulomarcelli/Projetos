# Créditos de terceiros (frontend da Iris)

Dados, fontes e trechos de interface que vêm de terceiros, com a licença de cada um. A lista completa das
dependências está no `package.json`; cada pacote traz a sua licença em `node_modules/<pacote>/LICENSE`.

## Dados do mapa

| O quê | Onde no projeto | Origem | Licença |
|---|---|---|---|
| Códigos e posição aproximada de cada país | `src/components/relations/geo/paises-iso3.json` (gerado por `scripts/gerar-paises-iso3.mjs`) | [mledoze/countries](https://github.com/mledoze/countries) (pacote `world-countries`) | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1.0/). O arquivo é uma base derivada e segue sob a ODbL. A atribuição aparece no rodapé do mapa de relações. |
| Nomes dos países em português do Brasil | o mesmo arquivo | [Unicode CLDR](https://cldr.unicode.org/), pelo `Intl` do Node | [Unicode License v3](https://www.unicode.org/license.txt) |
| Contornos dos países (1:110m) | `src/components/relations/geo/contornos.json` (gerado por `scripts/gerar-mapa.mjs`) | [Natural Earth](https://www.naturalearthdata.com/), via o pacote `world-atlas` | Natural Earth: domínio público. `world-atlas`: ISC. |

## Fontes

| Fonte | Pacote | Licença |
|---|---|---|
| Inter | `@fontsource-variable/inter` | SIL Open Font License 1.1 |
| Source Serif 4 | `@fontsource-variable/source-serif-4` | SIL Open Font License 1.1 |
| IBM Plex Mono | `@fontsource/ibm-plex-mono` | SIL Open Font License 1.1 |

## Componentes de interface

| Componente | Origem | Licença |
|---|---|---|
| `components/ui/painel-lateral.tsx` | usa o pacote `@animate-ui/react` | MIT + Commons Clause |
| `components/ui/indicador-deslizante.tsx` | reescrito a partir da ideia do Animate UI | código próprio |
| `components/ui/checkbox.tsx` | coss UI e shadcn/ui | MIT |
| `components/ui/native-select.tsx` | coss UI (padrão do shadcn/ui) | MIT |
| Ícones | `lucide-react` | ISC |

Código próprio desde 07/12/2026, no lugar de componentes copiados sem licença que permita redistribuir:
`components/landing/PoeiraDeLuz.tsx` (no lugar do "sparkles" do Aceternity) e
`components/analysis/v3/CriandoAnalise.tsx` (no lugar do "thinking prompt input" do 21st.dev).

## Pendente

- Gerar os avisos de licença no build (por exemplo, um `THIRD-PARTY-NOTICES.txt`), como pedem MIT e ISC.
- Confirmar a origem e a licença do código-base do `components/ui/particle-title.tsx` (trazido pelo Paulo; o arquivo diz "código original" sem dizer de onde veio).
- Escolher a licença do próprio projeto (o repositório ainda não tem `LICENSE`).

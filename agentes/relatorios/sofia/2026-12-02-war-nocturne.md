# WAR: Nocturne · tabuleiro e Design System

Sofia · 02/12/2026 · pedido da Sabrina para o Paulo

## 1. Pedido

Redesenhar no Figma o tabuleiro de um War com tema Warhammer 40K, a partir de uma imagem de referência, mantendo a estrutura exata do War tradicional (42 territórios, 6 regiões, mesmas contagens, bônus e fronteiras). No meio da tarefa veio uma correção do Paulo: usar só nomes do lore de Nocturne, sem inventar nada. O título passou a ser **WAR: Nocturne**, sem "Forge World".

## 2. A ideia

Nocturne visto do alto no Time of Trial: placas de terra coloridas boiando sobre um abismo de lava, a lua Prometheus no canto e moldura de bronze. Cor forte só nas regiões, para os marcadores de exército saltarem.

Partes da `design-skills` usadas:

- `figma-design-workflow`: inspecionar, planejar, criar em lotes, conferir por captura e documentar.
- `design-token` e `color-system`: tokens em três papéis por região (base, claro, escuro), superfícies, texto, rotas e jogadores, com contraste e "cor nunca sozinha".
- `illustration-style`: linguagem da águia e da caveira (vetor chapado, bronze com contorno escuro, desenho próprio).
- Skills do Figma: `figma-use`, `figma-generate-library` e `figma-generate-design`.

## 3. O que mudou

**Figma:** arquivo novo [WAR · Nocturne](https://www.figma.com/design/MjjiOsIVB2TCfczG7aSNmc) (rascunhos do Paulo).

| Página | O que tem |
|---|---|
| Capa | Águia, título, subtítulo e o aviso de projeto de fã |
| Fundamentos | Coleção de variáveis **Nocturne**: 46 variáveis com escopo e sintaxe CSS (18 de região, 12 de superfície/texto/rota/moldura, 6 de jogador, 10 de medida). 9 estilos de texto. Quadro com amostras ligadas às variáveis, tipografia e regras de medida |
| Componentes | **Exército** (7 variantes: 6 jogadores + Vazio, texto Número) · **Rótulo de território** (Nome, Prefixo, Mostrar prefixo) · **Rota** (Terra, Vazio, Saída orbital) · **Legenda / Região** · **Ornamento / Águia** · **Ornamento / Caveira** |
| Tabuleiro | Quadro `Tabuleiro 1920×1080`: abismo com rachaduras de lava, cratera, 6 regiões (42 territórios em vetor ligados às variáveis, massa de terra com brilho, relevo), 21 rotas (instâncias), 42 rótulos (instâncias), nomes das regiões, moldura com 4 águias e 3 caveiras, cartucho do título, legenda de regiões, bônus e rotas, aviso de fã |

**Repositório** (pasta nova `Projetos/War-Nocturne/docs/`):

- `MAP_DATA.md`: método, fontes dos nomes (com a nota sobre a Lexicanum), regiões, 42 territórios (id, nome, região, equivalente no War, âncora, símbolo, fonte), as 79 conexões e as decisões de desenho.
- `mapa-nocturne.json`: polígonos, âncoras, rotas e a lista de fronteiras do War (fonte única para a Karol).
- `tabuleiro-nocturne.png`: captura do tabuleiro exportada do Figma (1920 × 1080).
- `design-system.md` e `tokens.css`: tokens com os mesmos nomes do Figma, componentes, padrões e pendências.
- `geracao/`: `data.py`, `gen.py`, `build.py`, `sementes.json` e `verificar_mapa.py` (geração e conferência do mapa).

## 4. Capturas

- Tabuleiro final: `Projetos/War-Nocturne/docs/tabuleiro-nocturne.png`
- Fundamentos: `agentes/relatorios/sofia/2026-12-02-war-nocturne/fundamentos.png`
- Componentes: `agentes/relatorios/sofia/2026-12-02-war-nocturne/componentes.png`
- Prova da geometria (antes da arte, com âncoras e rotas): `agentes/relatorios/sofia/2026-12-02-war-nocturne/prova-geometria.png`
- Antes: a imagem de referência gerada por IA (não copiada para o repositório público).

## 5. Conferido em

- **Script** `verificar_mapa.py` sobre o JSON final: 42 territórios; 12/9/7/6/4/4 por região; ids e nomes sem repetição; cada território do War uma vez; símbolos 14/14/14; **79 conexões do mapa = 79 do War** (58 por terra, 21 por rota), nenhuma sobrando; menor fronteira de terra com 31 px; nenhuma rota cruzando território; pontas das rotas dentro dos dois territórios certos. Resultado: tudo certo.
- **Capturas do Figma** depois de cada etapa (fundo e territórios, relevo e rotas, rótulos, moldura e legenda, correções). Na última captura conferi: nenhum rótulo cortado ou encostado, legenda legível, título e aviso visíveis.
- **Contraste:** texto do rótulo `#F3E7CF` sobre a placa `#15100C` ≈ 15:1.
- Não se aplica: navegador, celular, console e build (não há código de interface nesta tarefa).

## 6. Ficou de fora

- **Fatos:** a Lexicanum bloqueou o acesso; os 13 nomes marcados "confirmado (2d4chan)" vêm de uma wiki de fãs e precisam de checagem antes de publicar (Sabrina).
- **Hesiod, Aethon e Heliosa** não foram usados (não confirmados). Se a checagem confirmar, podem substituir nomes descritivos.
- **Estados de interação** (território selecionado, origem, alvo, sem ação), **cartas** e **versão celular** não foram desenhados: o pedido era o tabuleiro e o Design System enxuto.
- A rota Planalto Nordeste → Themian Ash Ridges foi ajustada à mão (dois trechos); o `build.py` sozinho gera a versão reta. Está documentado no MAP_DATA.
- Sem commit e sem push, como pedido.

Problemas separados por tipo:

- **Visual:** a águia é correta, mas simples; as rachaduras de lava ainda chamam um pouco de atenção no abismo (baixei para 45%).
- **Conteúdo:** nomes "confirmado (2d4chan)" sem segunda fonte; posição das cidades nas regiões é escolha de jogo, não lore.
- **Código:** nada implementado ainda; o JSON está pronto para a Karol.

## 7. Próximos passos

1. **Sabrina:** conferir na Lexicanum os nomes e os fatos da seção 2 do MAP_DATA (prioridade alta, antes de qualquer publicação).
2. **Paulo:** aprovar a direção (regiões, lua como Oceania, nomes descritivos em português) e decidir sobre commit.
3. **Sofia:** desenhar os estados do território e as cartas (triângulo, quadrado, círculo, coringa) no mesmo Design System.
4. **Karol:** implementar o tabuleiro a partir de `mapa-nocturne.json`, `tokens.css` e `design-system.md`, e rodar `verificar_mapa.py` no CI.
5. **Sofia:** versão do tabuleiro para celular e segunda passada na águia.

```text
ENTREGA
Resumo: Arquivo Figma "WAR · Nocturne" com Design System enxuto (46 variáveis, 9 estilos, 6 componentes) e o tabuleiro 1920×1080 com 42 territórios em 6 regiões, fronteiras iguais às do War (79 conexões: 58 por terra, 21 por rota), nomes só do lore de Nocturne ou descritivos, moldura com águias e caveiras próprias e legenda. Repositório com MAP_DATA, JSON do mapa, PNG, design-system.md, tokens.css e scripts de geração e conferência.
Arquivos: https://www.figma.com/design/MjjiOsIVB2TCfczG7aSNmc · Projetos/War-Nocturne/docs/ (MAP_DATA.md, mapa-nocturne.json, tabuleiro-nocturne.png, design-system.md, tokens.css, geracao/) · agentes/relatorios/sofia/2026-12-02-war-nocturne.md
Conferido: verificar_mapa.py (tudo certo), capturas do Figma após cada etapa, contraste do rótulo 15:1.
Pendências: Lexicanum não consultada (13 nomes só na 2d4chan); estados, cartas e versão celular não desenhados; sem commit.
Próximo: Sabrina confere os nomes; Paulo aprova; Karol implementa a partir do JSON e dos tokens.
```

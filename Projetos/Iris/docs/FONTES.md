# Fontes de RI numa API só

A pasta `fontes_oficiais/` lê chancelarias, organismos, dados, centros de análise e imprensa e devolve tudo no mesmo formato. Não usa IA e não grava no banco.

## Usar

| Rota | O que devolve |
|---|---|
| `GET /fontes?tipo=oficial` | O catálogo |
| `GET /fontes/itamaraty/itens?limite=10` | As publicações de uma fonte |
| `GET /fontes/busca?q=sanctions` | Várias fontes de uma vez, com a lista das que falharam |
| `GET /fontes/banco-mundial/serie?pais=BRA&indicador=NY.GDP.MKTP.CD` | Uma série por ano |
| `GET /fontes/comtrade/serie?pais=BRA&indicador=TOTAL&ate=2023` | Exportações por parceiro |

A busca procura as palavras na língua da fonte e traz até 10 itens de cada uma. Nos feeds, ela só alcança as publicações recentes. OTAN, diário oficial dos EUA, OpenAlex e Ipea buscam no próprio site.

Para conferir todas ao vivo: `python -m fontes_oficiais`. O comando avisa quando uma fonte cai ou para de publicar.

## Nas análises

Ao criar uma análise, a Iris procura notícias na GDELT, nos feeds e nestas fontes. Entram as publicações recentes de órgãos oficiais e centros de análise que falam do assunto e dos atores da pergunta. Cada uma vai marcada como `imprensa`, `oficial` ou `analise`, para o texto dizer quem está falando. Se as fontes caírem, a análise sai sem elas e o registro diz isso.

## Regras

- **Tipo e origem sempre visíveis.** `oficial` é a posição do ator, não a prova do fato.
- **Só título, resumo curto, data e link.** O texto inteiro fica no site de origem.
- **Site que recusa fica fora.** O `robots.txt` é respeitado, com o intervalo que o site pede. Não há disfarce de navegador, contorno de desafio nem uso de chave encontrada no site.
- **Nenhum endereço livre.** Só entram as fontes do catálogo.
- **Memória de 30 minutos**, para não repetir pedidos.

O `robots.txt` não substitui os termos de uso. Antes de abrir a Iris ao público, confira os termos de cada fonte, principalmente os da imprensa.

## Como as fontes foram descobertas

O método veio da skill [reverse-api-engineer](https://github.com/kalil0321/reverse-api-engineer) (MIT): abrir o site num navegador, ver de onde vêm os dados e escrever um leitor. A ordem de preferência é API oficial, feed, dados que o site usa e, por último, a página. OTAN e OMS vieram dos dados que o site usa; eles não são uma API documentada e podem mudar sem aviso.

A lista do que recusou está em `fontes_oficiais/catalogo.py`.

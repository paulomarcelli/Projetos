"""Fontes de RI numa API só: chancelarias, organismos, dados, centros de análise e imprensa.

- `catalogo`: a lista das fontes e como cada uma é lida;
- `leitores`: cada formato (feed, página, JSON) vira o mesmo `Item` ou `Ponto`;
- `servico`: rede com robots.txt, intervalo por site, limite de tamanho e memória curta.

Só devolve título, resumo curto, data e link. O texto inteiro fica no site de origem.
"""

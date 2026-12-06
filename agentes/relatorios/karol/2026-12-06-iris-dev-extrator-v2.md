# Iris: iris_dev reprocessado com o extrator v2

Data: 06/12/2026. Aprovação do Paulo, repassada pela coordenação. Partes da `superpowers` usadas: verification-before-completion.

## Passos

1. **Backup:** `/home/user/backups/iris_dev-2026-12-06-antes-extrator-v2.dump`.
   - Formato custom do `pg_dump`, pasta com permissão 700.
   - Restaurei numa base temporária, as 10 contagens bateram com o `iris_dev`, e apaguei a base temporária.
   - Para voltar: `pg_restore --clean -d iris_dev <arquivo>`.
2. **Migração:** o `iris_dev` estava na 0005 e subiu para a 0008 (0006 unicidade por evidência, 0007 análises, 0008 Optimizer).
3. **Estimativa:** 132 trechos, máximo US$ 0,366 e provável US$ 0,128. Ficou abaixo de US$ 2, então segui.
4. **Limpeza do grafo:** `TRUNCATE graph_entities, graph_extractions, graph_communities CASCADE`, que leva junto menções, relações e mudanças.
   - Só o grafo derivado foi apagado: fontes, trechos e notícias ficaram intactos.
   - É o mesmo procedimento do clone da Fase 3.
5. **Extração v2:** `python -m graphrag.extrair --teto-usd 0.5`.
   - 132 chamadas, 0 falhas, 127 s.
   - Descartes: 28 evidências sem nenhuma das pontas, 5 sem evidência, 2 sem entidade.

## Antes e depois

| | Antes (v1) | Depois (v2) |
|---|---|---|
| Entidades | 108 | 102 |
| Relações (afirmações) | 137 | 66 |
| Menções | 298 | 272 |
| Mudanças no tempo | 9 | 3 |
| Trechos extraídos | 132 | 132 |
| Fontes, trechos e notícias | 69 / 132 / 69 | 69 / 132 / 69 |

As 66 relações vêm de 30 fontes. O clone da Fase 3 deu 76 relações: o modelo não é determinístico, e o v2 é mais conservador que o v1.

## Conferência

- Relações órfãs: nenhuma, em todos os casos conferidos:
  - entidade de origem ou de destino que não existe: 0;
  - trecho que não existe: 0;
  - fonte que não existe: 0;
  - trecho que mudou de texto: 0;
  - relação ainda do extrator antigo: 0.
- Menções órfãs: 0.
- Trechos sem extração: 0.
- 51 entidades aparecem só em menções, sem relação. Isso é esperado: a entidade é registrada quando aparece no trecho.
- `GET /graph/countries`, que agora inclui `fontes`: 200, com 12 relações entre países, todas com fonte, 21 fontes no total e nenhum `null`.

Os bancos da Sabrina (`iris_rev3_*` e `iris_rev45_*`) não foram tocados.

**Custo real: US$ 0,0154** (Monitor: 172.131 tokens de entrada, 85% com acerto de cache, e 18.384 de saída).

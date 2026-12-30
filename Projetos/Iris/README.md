<div align="center">

# 👁️ Iris · Inteligência estratégica em Relações Internacionais

**Entenda o presente. Explore os futuros.**

Pergunte sobre uma questão internacional: a Iris explica o que está acontecendo, quem está envolvido e quais trajetórias são possíveis, com a fonte de cada afirmação.

[![Abrir a prévia](https://img.shields.io/badge/ABRIR_A_PR%C3%89VIA-080c12?style=for-the-badge&logo=githubpages&logoColor=f2c45a)](https://paulomarcelli.github.io/Projetos/Projetos/Iris/)

![React](https://img.shields.io/badge/React_19-0f1620?style=flat-square&logo=react&logoColor=52c7e8)
![TypeScript](https://img.shields.io/badge/TypeScript-0f1620?style=flat-square&logo=typescript&logoColor=52c7e8)
![Vite](https://img.shields.io/badge/Vite-0f1620?style=flat-square&logo=vite&logoColor=52c7e8)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_4-0f1620?style=flat-square&logo=tailwindcss&logoColor=52c7e8)
![Motion](https://img.shields.io/badge/Motion-0f1620?style=flat-square&logo=framer&logoColor=52c7e8)
![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-0f1620?style=flat-square&logo=shadcnui&logoColor=52c7e8)
![FastAPI](https://img.shields.io/badge/FastAPI-0f1620?style=flat-square&logo=fastapi&logoColor=52c7e8)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL_+_pgvector-0f1620?style=flat-square&logo=postgresql&logoColor=52c7e8)

<br>

<img src="docs/readme/hero.webp" alt="Página inicial da Iris: IRIS em letras grandes, Pense o amanhã em cenários, a partir dos sinais de hoje, e os botões Começar uma investigação e Ver o que a Iris faz" width="860">

</div>

<br>

> [!IMPORTANT]
> **Projeto em desenvolvimento.** O motor de investigação já funciona no servidor de testes (busca híbrida, grafo temporal, cenários, conversa e controle de custo), mas a API ainda não está hospedada. A prévia publicada roda **sem servidor**, com uma investigação de exemplo identificada na tela como "dados de exemplo". Nada do que aparece nela é resultado real da Iris.

## ✨ A ideia

A Iris é uma plataforma de **prospectiva estratégica** para Relações Internacionais. Ela não tenta prever o futuro: monta cenários como **hipóteses**, separa fato, inferência, hipótese e incerteza em cada frase e mostra de onde vem cada afirmação.

Toda análise segue o mesmo **método prospectivo**: a pergunta e o recorte → as evidências → o sistema e os atores → os fatores de mudança e as incertezas críticas → os cenários → os sinais a acompanhar.

## 🌅 O visual: Horizonte

A interface (redesign v3, "Horizonte") parte de uma imagem: **o horizonte visto de órbita**, a curva da Terra acendendo no amanhecer. O arco aparece uma vez por tela, atrás do conteúdo; o resto é calmo, para a análise ser lida sem ruído.

- **Temas claro e escuro** desenhados, não invertidos; o tema segue o sistema ou a escolha da pessoa.
- **Uma cor por papel:** azul para ações e seleção; âmbar só para hipótese e incerteza; verde e vermelho só para estados reais do sistema.
- **Cenários com cor fixa:** **A** continuidade, **B** transformação, **C** ruptura, sempre em fio, letra e rótulo.
- **Sem números de probabilidade:** plausibilidade, confiança e incerteza aparecem em palavras.
- **Movimento com propósito:** controles que deslizam, caixas que se marcam, blocos que abrem com suavidade. Tudo respeita o "reduzir movimento" do sistema e a opção das Configurações.
- **Componentes:** shadcn/ui, Animate UI e coss como base, adaptados aos tokens da Iris; Motion para animação.

O design system está em [`frontend/docs/redesign-v3/`](frontend/docs/redesign-v3/) e no Figma.

## 🧭 Como funciona

<table>
  <tr>
    <td width="50%"><img src="docs/readme/inicio.webp" alt="Início da plataforma: O que vamos explorar com prospectiva?, o campo de pergunta, três exemplos e o arco do horizonte embaixo"></td>
    <td width="50%"><img src="docs/readme/delimitacao.webp" alt="A delimitação da pergunta: região, atores, horizonte e objetivo, cada um com Editar, e o botão Gerar análise prospectiva"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>1. A pergunta</b>: sobre um futuro, com sugestões para começar</sub></td>
    <td align="center"><sub><b>2. A delimitação</b>: a Iris sugere o que leu na pergunta, e você confere antes de gerar</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/readme/criando.webp" alt="Criando a análise: as cinco etapas do método na conversa, à esquerda, e o lugar da análise, à direita"></td>
    <td width="50%"><img src="docs/readme/area-de-trabalho.webp" alt="A conversa à esquerda, com os três cenários, e a análise à direita"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>3. Criando a análise</b>: cada etapa do método aparece quando fica pronta</sub></td>
    <td align="center"><sub><b>4. Conversa e análise lado a lado</b>: pergunte sobre qualquer parte</sub></td>
  </tr>
</table>

## 📖 A análise em três partes

Uma leitura contínua, do essencial ao detalhe:

1. **Entender: o que está em jogo.** A conclusão primeiro, depois a conjuntura, os atores e os limites da análise.
2. **Futuros possíveis.** Uma matriz: as duas incertezas que decidem o rumo são os eixos, e cada futuro mora no quadrante que o gera. Cada um abre numa página, com o que muda, do que depende e o que observar. São caminhos possíveis, não previsões.
3. **Fundamentos: por que estes futuros.** O mapa de quem se relaciona com quem, as forças do caso, os sinais e as fontes.

A análise sai em PDF e em **policy brief**, com as referências no formato ABNT.

<table>
  <tr>
    <td width="50%"><img src="docs/readme/entender.webp" alt="Parte 1, Entender, no tema claro: a pergunta, a conclusão, os acontecimentos recentes e os atores"></td>
    <td width="50%"><img src="docs/readme/futuros.webp" alt="Parte 2, Futuros possíveis: a matriz com os cenários A, B e C, cada um no quadrante das duas incertezas"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Entender</b> (tema claro): a conclusão, a conjuntura e os atores</sub></td>
    <td align="center"><sub><b>Futuros possíveis</b>: cada futuro no cruzamento das duas incertezas</sub></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/readme/fundamentos.webp" alt="Parte 3, Fundamentos: o mapa de quem se relaciona com quem, hoje e em cada cenário"></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><sub><b>Fundamentos</b>: o mapa, as forças, os sinais e as fontes</sub></td>
  </tr>
</table>

## 🗺️ Mapa de relações e linha do tempo

Cada análise que você cria aparece nas duas telas, escolhida no alto da página. No mapa, cada ligação diz o porquê e leva à fonte.

<table>
  <tr>
    <td width="50%"><img src="docs/readme/relacoes.webp" alt="Mapa de relações: vistas Hoje, A, B e C, as ligações entre países no mapa e a lista de relações ao lado"></td>
    <td width="50%"><img src="docs/readme/linha-do-tempo.webp" alt="Linha do tempo no tema claro: os fatos chegam até hoje, e de hoje saem os três futuros, ano a ano"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Mapa de relações</b>: quem se relaciona com quem, hoje e em cada cenário, com a fonte de cada ligação</sub></td>
    <td align="center"><sub><b>Linha do tempo</b>: o que já aconteceu e os três futuros, ano a ano</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/readme/celular.webp" alt="A Iris no celular: o início, a análise com as abas Conversa e Análise, e a matriz de futuros" width="760"><br>
  <sub><b>No celular</b>: abas Conversa | Análise, a mesma leitura em uma coluna</sub>
</p>

## 🏗️ O que já existe

| Parte | Estado |
|---|---|
| Interface (página inicial, conversa, análise em 3 partes, cenários, mapa de relações, linha do tempo, monitoramento, base de conhecimento, conta, configurações, PDF e policy brief) | 🟢 Pronta, com dados de exemplo na prévia |
| Acervo: envio de PDF, EPUB, HTML, TXT e legendas, com origem e licença obrigatórias, quarentena e dono de cada documento | 🟢 Pronto ([`docs/ACERVO.md`](docs/ACERVO.md)) |
| Busca híbrida (palavras + significado + reordenação) e grafo temporal de atores e relações | 🟢 Pronta |
| Motor prospectivo: cenários A, B e C com argumentos contra, relações entre países e poucas notícias recentes, com teto de custo por análise (US$ 0,25) | 🟢 Pronto no servidor de testes |
| Catálogo de fontes de Relações Internacionais (órgãos oficiais, organismos, centros de pesquisa e imprensa), usado para achar e marcar a origem das notícias | 🟢 Pronto ([`docs/FONTES.md`](docs/FONTES.md)) |
| Conversa em tempo real, com cada frase marcada como fato, inferência, hipótese ou limitação | 🟢 Pronta |
| Controle de custo: teto diário por pessoa, por rede e total, reaproveitamento de respostas e registro de gastos | 🟢 Pronto |
| Login com e-mail e senha e com o Google | 🟢 Pronto, desligado até a hospedagem |
| Exportar os dados e apagar a conta | 🟡 Pronto na API, falta o botão na tela |
| Hospedagem (Render com domínio próprio) | 🟡 Preparada ([`docs/HOSPEDAGEM.md`](docs/HOSPEDAGEM.md)), ainda não criada |
| Política de privacidade e termos de uso | 🔴 A fazer, com revisão jurídica |

Nenhuma análise traz probabilidade em número, e todo fato cita a fonte com veículo, data e link. O acervo só aceita material de domínio público, documento oficial ou licença aberta.

## 🛠️ Como rodar

**Interface** (com os dados de exemplo):

```bash
cd frontend
npm install
npm run dev
```

Para gerar a prévia estática, a mesma que está no Pages (`frontend/dist-previa/`):

```bash
npm run build:previa
```

**API** (Python 3.12, [uv](https://docs.astral.sh/uv/) e Docker para o PostgreSQL):

```bash
uv sync
cp .env.example .env
docker compose up -d --wait
uv run alembic upgrade head
uv run uvicorn backend.main:create_app --factory --reload
```

O passo a passo completo da API, os testes e os limites de segurança estão em [`docs/BACKEND.md`](docs/BACKEND.md). A API de fontes está em [`docs/FONTES.md`](docs/FONTES.md), o acervo em [`docs/ACERVO.md`](docs/ACERVO.md), as notícias em [`docs/NOTICIAS.md`](docs/NOTICIAS.md) e a hospedagem em [`docs/HOSPEDAGEM.md`](docs/HOSPEDAGEM.md).

## 📁 Estrutura

```text
Iris/
├── frontend/              # interface: React 19, Vite, TypeScript, Tailwind 4
├── backend/               # API FastAPI: login, análises, conversa, documentos, grafo
├── acervo/                # importação em lote do acervo (dedup, retomada, teto de custo)
├── ingestion/             # leitura de PDF, EPUB, HTML, TXT e legendas
├── rag/                   # busca híbrida e reordenação
├── fontes_oficiais/       # catálogo e API de fontes de Relações Internacionais
├── graphrag/              # grafo temporal de atores, relações e afirmações
├── prospective_engine/    # motor prospectivo: dossiê, cenários, conversa
├── optimizer/             # cache, orçamento diário e monitor de custo
├── daily_intelligence/    # coletor de notícias
├── database/              # modelos e migrações (PostgreSQL + pgvector)
├── shared/                # configuração e cliente de IA
├── infra/                 # inicialização do contêiner
├── tests/                 # testes da API (pytest)
├── docs/                  # BACKEND, ACERVO, NOTICIAS, HOSPEDAGEM e as imagens deste README
├── Dockerfile
└── render.yaml            # serviço web + Postgres no Render
```

<div align="center">
<br>

Feito com 👁️ por **Paulo Marcelli** · ADS · FECAP

</div>

# Equipe no Codex

Esta adaptação mantém os originais em `.claude/` e `agentes/`.

## Arquivos

- `AGENTS.md`: regras, encaminhamento de tarefas e caminhos.
- `.codex/agents/{sofia,gabriela,karol,sabrina}.toml`: quatro agentes nativos, com as instruções originais e uma abertura de compatibilidade.
- `.agents/skills/`: 60 links simbólicos relativos para todas as pastas de `.claude/skills/`. Não há cópia de skills nem download externo.

As instruções de cada agente preservam o corpo original. No começo da tarefa, a agente também lê a fonte atual, o protocolo e a memória inteira. O modelo é herdado da sessão.

## Uso

Abra o checkout desta branch no Codex e inicie uma sessão nova para carregar as instruções e agentes. Peça, por exemplo: "Sofia, revise esta landing page" ou "Sabrina, monte o plano". A sessão usa as ferramentas disponíveis e informa as ausentes.

No Windows, o Git precisa materializar links simbólicos. Confira `git config --get core.symlinks` e se `.agents/skills/design-skills` é um link que abre a pasta original. Sistemas com links desativados podem materializar um arquivo de texto com o destino; nesse caso a descoberta automática não está comprovada. As instruções apontam também para os caminhos originais, que podem ser lidos diretamente. Ajustar o Windows ou a configuração global do Git fica fora desta instalação.

## Declarações de skills

- Sofia: `design-skills`, obrigatória em toda tarefa.
- Gabriela: `content-strategy`, `social`, `copy-editing`, `humanizer`, `viral-hooks`, `viral-tiktok-content`, `viral-short-form-ideas`, `linkedin-post-writer`, `linkedin-content-planner`, `linkedin-repurposer`, `substack-ghostwriting`.
- Karol: `superpowers`, obrigatória em toda tarefa. O corpo original também recomenda outras skills.
- Sabrina: nenhuma fixa.
- `linkedin-referencias` é material de apoio, sem SKILL.md na raiz; o link preserva o acesso aos arquivos.

Todas as pastas foram expostas; isso não significa que toda pasta seja uma skill válida ou que seu conteúdo tenha sido executado. Nenhuma permissão para serviço externo é concedida por esses arquivos.

## Limitações e regras preservadas

- Não foram alterados arquivos em `.claude/` ou `agentes/`.
- Durante esta adaptação, aprendizados e relatórios ficam na resposta ou em `.codex/relatorios/`. A atualização das memórias originais está suspensa pela restrição atual do Paulo.
- O Escritório do Paulo usa execuções e eventos do Claude Code. Não foi integrado ao Codex.
- Figma, Affinity e Notion precisam estar disponíveis na sessão. Não foram instalados nem configurados.
- As quatro tarefas práticas do passo 6 ainda precisam ser executadas. A gravação dos arquivos não comprova carregamento em uma sessão nova.
- Não foi feito merge na main nem deploy.

## Fontes oficiais consultadas

- [Instruções AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md)
- [Agentes personalizados](https://learn.chatgpt.com/docs/agent-configuration/subagents)
- [Skills e links simbólicos](https://learn.chatgpt.com/docs/build-skills)

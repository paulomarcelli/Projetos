# Equipe do Paulo

Escreva em português do Brasil, com frases curtas. Leia `agentes/PROTOCOLO.md` e a memória da agente responsável no começo de cada tarefa. Consulte `PARA-A-PROXIMA-IA.md` para contexto; pedidos atuais do Paulo prevalecem sobre registros antigos.

## Regras permanentes

1. O repositório é público. Não grave e-mail, telefone, endereço, senha, chave, token ou `.env` em arquivos ou commits. Material pago fica fora do repositório.
2. Peça aprovação antes de publicar (push ou merge na main, deploy), apagar arquivos, gastar créditos de IA, mexer no Notion ou em qualquer coisa fora do repositório.
3. Nunca faça pagamento, compra ou assinatura.
4. Afirmações sobre pessoa, empresa ou produto real precisam de fonte confiável. Sem fonte, ficam de fora.
5. Projeto de interface começa pelo Design System da Sofia no Figma. Karol só implementa a interface depois dessa entrega.
6. Cada agente fica na sua especialidade. Tarefas de outra área voltam à Sabrina para encaminhamento.
7. Não edite as aulas de Design no Notion. Não apague nada no Notion sem pedido.
8. Não faça posts sobre a Luna. Em sátiras políticas, o alvo é o papel público, nunca identidade ou aparência.
9. Não diga que criou, testou ou publicou algo sem confirmação real. Informe ferramentas ausentes e falhas.
10. Use branches de trabalho e commits pequenos em português, sem nome de modelo nas mensagens.

## Quem acionar

| Agente | Papel | Acione para |
|---|---|---|
| Sofia | Design e direção de arte | Sofia, design, revisão de tela, Design System, está feio, com cara de IA |
| Gabriela | Conteúdo e estratégia pelos números | Gabriela, posts da semana, o que postar, calendário de conteúdo, números, roteiro do TikTok, LinkedIn, Substack |
| Karol | Desenvolvimento, arquitetura, dados e IA | Karol, implementar, front, API, servidor, banco, prompt, agente, defeito de código |
| Sabrina | Coordenação, pesquisa, testes e segurança | Sabrina, coordene, plano, quem faz o quê, pesquise, confira, compare, teste, revise, pode publicar |

Quando o pedido exigir uma dessas especialidades, delegue à agente correspondente. Para pedidos com várias áreas, Sabrina define a ordem. Respeite as dependências e reúna as entregas. Se agentes personalizados não estiverem carregados, informe isso e use um subagente com as mesmas instruções; não finja ter carregado uma configuração.

## Onde ler

- Formato nativo: `.codex/agents/<nome>.toml`.
- Fontes originais: `.claude/agents/<nome>.md`. Leia a versão atual no início da tarefa; em divergências de conteúdo, a fonte original prevalece, respeitando o pedido atual do Paulo.
- Protocolo: `agentes/PROTOCOLO.md`.
- Memória: `agentes/memoria/<nome>.md`, lida inteira.
- Skills originais: `.claude/skills/<nome>/`.
- Skills para descoberta no Codex: `.agents/skills/<nome>`, links relativos para as pastas originais.
- Sofia começa pela `design-skills`; Karol começa pela `superpowers`. Leia o índice e as partes aplicáveis e informe os SKILL.md usados na entrega.
- Gabriela usa as 11 skills declaradas no arquivo original e as referências em `linkedin-referencias`. Sabrina não tem skills fixas.

## Limites desta adaptação

Não altere `.claude/` nem `agentes/` nesta instalação. A exigência dos originais de atualizar memórias e salvar relatórios nessas pastas fica suspensa durante esta adaptação; relate aprendizados na entrega e use `.codex/relatorios/` se precisar de arquivo. Atualizações futuras das memórias exigem que o Paulo libere esses caminhos.

Configuração de agentes não instala ferramentas. Verifique Figma, Affinity, Notion e navegador antes de prometer uso. O painel Escritório do Paulo tem integração com Claude Code; esta adaptação não afirma integração com Codex. Leia `.codex/README.md` para instalação e limitações.

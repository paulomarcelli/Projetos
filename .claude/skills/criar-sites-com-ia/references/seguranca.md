# Checklist de segurança antes de publicar

## Segredos
- Nenhuma chave de API, senha ou token no código do front-end — tudo que vai pro navegador é público.
- Segredos ficam em `.env`, e `.env` está no `.gitignore`.
- Conferir o histórico do Git: se uma chave já foi commitada, ela vazou — revogar e gerar outra.

## Front-end
- Formulários validam e limitam os dados recebidos.
- Nunca inserir texto vindo do usuário com `innerHTML` sem tratar (risco de XSS); preferir `textContent`.
- Links externos com `target="_blank"` usam `rel="noopener noreferrer"`.
- Scripts de terceiros só de fontes confiáveis, com versões fixas.

## Se o site tiver backend, login ou banco de dados
- Senhas sempre com hash (bcrypt/argon2), nunca em texto puro.
- Consultas ao banco parametrizadas (nunca montar SQL concatenando texto do usuário).
- Autenticação e permissões checadas no servidor, não só no front-end.
- Limite de requisições (rate limit) em login e formulários.
- Mensagens de erro sem detalhes internos (stack trace, nomes de tabelas).

## Se o site usar IA (API de LLM)
- A chamada à API acontece no servidor, nunca no navegador.
- Limitar tamanho da entrada e o gasto por usuário.
- Tratar o texto do usuário como dado, não como instrução (prompt injection).

## Publicação
- HTTPS ativo.
- Dependências atualizadas (`npm audit` ou equivalente).
- Nenhum arquivo de teste, backup ou `.env` publicado.

## Como o agente de segurança deve revisar
Ler todo o código, listar problemas por gravidade (crítico, médio, baixo), explicar o risco em linguagem simples e sugerir a correção. Não aplicar correções sem confirmação do usuário.

# Spotify no Starlet 0.7
Toque em **Entrar com Spotify**. Autorize na página do Spotify e volte ao Starlet. Confira os cinco primeiros itens, escolha músicas ou artistas e toque em **Aplicar ranking**. Para mudar o período, use **Ver ranking do Spotify**. Sair encerra a sessão no Starlet e mantém o rascunho e a sessão do navegador no Spotify.

O acesso usa PKCE com user-top-read. O token de acesso fica apenas na memória até expirar ou até fechar a página. O rascunho guarda os nomes aplicados. Para revogar o acesso, use https://www.spotify.com/account/apps/ .

A API fornece rankings aproximados de quatro semanas, seis meses ou um ano. Para uma semana ou mês exato com contagens, use **Importar print**.

## Administração
O identificador público vem de web/config.js. Nunca inclua o Client Secret. No painel do aplicativo em https://developer.spotify.com/dashboard, mantenha cadastrados os retornos abaixo.
- Android `studio.starlet.recap://callback`
- Windows `http://127.0.0.1:8000/`

Se a porta 8000 estiver ocupada, feche a outra instância e reabra o Starlet. O modo de desenvolvimento restringe o acesso a contas autorizadas pelo Spotify para esse aplicativo.

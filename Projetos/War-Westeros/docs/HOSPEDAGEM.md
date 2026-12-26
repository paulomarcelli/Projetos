# Hospedar no Render

Nada foi publicado. O arquivo `render.yaml` desta pasta só descreve o serviço.

1. No Render, escolha **New → Blueprint** e o repositório Projetos.
2. Escolha a branch com o modo online e informe o caminho `Projetos/War-Westeros/render.yaml`. O arquivo da raiz é de outro projeto.
3. Confira o preço do serviço e do disco na tela antes de confirmar. O plano é pago, porque o Render só oferece disco permanente em serviços pagos.
4. Depois de criado, abra o endereço que o Render mostrar, crie uma sala e entre pelo link em outro aparelho.

Publicar uma versão nova é manual, em **Manual Deploy**. Com disco, o serviço fica fora do ar por alguns segundos a cada publicação. As salas ficam gravadas e a partida continua. Use uma instância só: o disco não pode ser dividido entre várias.

## Testar sem pagar

Troque `plan` para `free` e apague o bloco `disk` e a variável `WAR_DADOS`. O jogo funciona, mas um reinício, uma publicação ou o sono por falta de uso apagam as salas em andamento.

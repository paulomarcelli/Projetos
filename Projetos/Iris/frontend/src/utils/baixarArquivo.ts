/** Entrega um arquivo montado aqui (ou vindo do servidor) como download do navegador. */
export function baixarArquivo(nome: string, conteudo: Blob) {
  const url = URL.createObjectURL(conteudo);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  // o navegador precisa do endereço até começar o download
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

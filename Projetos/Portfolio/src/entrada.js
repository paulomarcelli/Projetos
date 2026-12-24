if (new URLSearchParams(location.search).get('versao') === 'tunel') {
  const font = document.createElement('link')
  font.rel = 'stylesheet'
  font.href = 'https://fonts.googleapis.com/css2?family=Geist:wght@400;500&display=swap'
  document.head.append(font)
  import('./main.js')
} else {
  import('./limao.js')
}

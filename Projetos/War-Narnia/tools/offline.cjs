// Gera uma edição solo autocontida a partir do cliente, sem servidor.
const fs = require('node:fs'),
  path = require('node:path'),
  esbuild = require('esbuild');
const out = (process.argv[2] && path.resolve(process.argv[2])) || 'Solo.html';
process.chdir(path.resolve(__dirname, '../packages/client'));
const result = esbuild.buildSync({
  absWorkingDir: process.cwd(),
  entryPoints: ['src/main.tsx'],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  outdir: 'offline',
  jsx: 'automatic',
  define: { 'import.meta.env.DEV': 'false', 'process.env.NODE_ENV': '"production"' },
  external: ['/assets/*'],
});
const files = fs.readdirSync('public/assets').filter((f) => /\.(png|webp|glb)$/.test(f));
const assets = Object.fromEntries(
  files.map((f) => [
    '/assets/' + f,
    'data:' +
      (f.endsWith('.glb') ? 'model/gltf-binary' : 'image/' + f.split('.').pop()) +
      ';base64,' +
      fs.readFileSync('public/assets/' + f).toString('base64'),
  ]),
);
const js = result.outputFiles
  .find((f) => f.path.endsWith('.js'))
  .text.replace(/"\/assets\/[\w.-]+"/g, (a) => 'window.midias[' + a + ']')
  .replaceAll('</script', '<\\/script');
const css = result.outputFiles
  .find((f) => f.path.endsWith('.css'))
  .text.replace(/\/assets\/[\w.-]+/g, (a) => assets[a] || a);
const html = fs
  .readFileSync('index.html', 'utf8')
  .replace(/<link[^>]+>/g, '')
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(/<script.*<\/script>/, () => '<script>window.midias=' + JSON.stringify(assets) + ';' + js + '</script>');
fs.writeFileSync(out, html);

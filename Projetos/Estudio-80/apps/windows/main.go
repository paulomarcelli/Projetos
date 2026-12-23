// Estúdio 80 para Windows: serve a página de dentro do programa, só para este computador,
// e abre em janela própria com o Edge (que já vem no Windows) ou o Chrome.
package main

import (
	"embed"
	"io/fs"
	"mime"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync/atomic"
	"time"
)

//go:embed web
var arquivos embed.FS

var ultimo atomic.Int64 // último sinal de vida da janela

const pulso = `<script>setInterval(()=>fetch('/vivo').catch(()=>{}),5000)</script></body>`

func servidor(end string) http.Handler {
	web, _ := fs.Sub(arquivos, "web")
	pagina, _ := fs.ReadFile(web, "index.html")
	html := strings.Replace(string(pagina), "</body>", pulso, 1)
	estatico := http.FileServer(http.FS(web))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != end { // só aceita a própria janela
			http.Error(w, "negado", http.StatusForbidden)
			return
		}
		ultimo.Store(time.Now().Unix())
		w.Header().Set("Cache-Control", "no-store")
		switch r.URL.Path {
		case "/vivo":
			w.WriteHeader(http.StatusNoContent)
		case "/":
			w.Header().Set("Content-Type", "text/html; charset=utf-8")
			w.Write([]byte(html))
		default:
			estatico.ServeHTTP(w, r)
		}
	})
}

func navegador() string {
	if n := os.Getenv("ESTUDIO80_NAVEGADOR"); n != "" {
		return n
	}
	for _, app := range []string{`Microsoft\Edge\Application\msedge.exe`, `Google\Chrome\Application\chrome.exe`} {
		for _, v := range []string{"ProgramFiles(x86)", "ProgramFiles", "LocalAppData"} {
			if b := os.Getenv(v); b != "" {
				if c := filepath.Join(b, app); existe(c) {
					return c
				}
			}
		}
	}
	return ""
}

func existe(c string) bool { _, e := os.Stat(c); return e == nil }

func main() {
	// O registro do Windows às vezes troca o tipo do .js; aqui os tipos ficam fixos.
	for ext, tipo := range map[string]string{".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".woff2": "font/woff2"} {
		mime.AddExtensionType(ext, tipo)
	}
	l, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		os.Exit(1)
	}
	end := l.Addr().String()
	ultimo.Store(time.Now().Unix())
	go http.Serve(l, servidor(end))
	url := "http://" + end + "/"

	inicio := time.Now()
	if n := navegador(); n != "" {
		base, err := os.UserCacheDir()
		if err != nil {
			base = os.TempDir()
		}
		c := exec.Command(n, "--app="+url, "--user-data-dir="+filepath.Join(base, "Estudio80"), "--window-size=1280,860",
			"--no-first-run", "--no-default-browser-check", "--disable-background-mode")
		if c.Start() == nil {
			c.Wait()
			if time.Since(inicio) > 5*time.Second {
				return // a janela foi fechada
			}
		}
	} else {
		exec.Command("rundll32", "url.dll,FileProtocolHandler", url).Start()
	}
	// Janela entregue a outro processo: fica no ar enquanto ela der sinal de vida.
	for time.Now().Unix()-ultimo.Load() < 180 {
		time.Sleep(5 * time.Second)
	}
}

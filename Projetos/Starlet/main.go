package main

import (
	"embed"
	"encoding/json"
	"fmt"
	"io/fs"
	"mime"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"sync/atomic"
	"time"
)

//go:embed web/*
var content embed.FS

func main() {
	l, e := net.Listen("tcp", "127.0.0.1:8000")
	if e != nil {
		l, e = net.Listen("tcp", "127.0.0.1:0")
	}
	if e != nil {
		return
	}
	addr := l.Addr().String()
	url := "http://" + addr + "/"
	var last atomic.Int64
	last.Store(time.Now().Unix())
	for ext, m := range map[string]string{".js": "application/javascript", ".css": "text/css", ".woff2": "font/woff2", ".gz": "application/octet-stream"} {
		mime.AddExtensionType(ext, m)
	}
	f, _ := fs.Sub(content, "web")
	files := http.FileServer(http.FS(f))
	dir, _ := os.UserConfigDir()
	path := filepath.Join(dir, "Starlet", "draft.json")
	go func() {
		for {
			time.Sleep(time.Minute)
			if time.Now().Unix()-last.Load() > 900 {
				l.Close()
				return
			}
		}
	}()
	fmt.Println(url)
	exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", url).Start()
	http.Serve(l, http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != addr || r.Header.Get("Origin") != "" && r.Header.Get("Origin") != "http://"+addr {
			http.Error(w, "403", 403)
			return
		}
		last.Store(time.Now().Unix())
		if r.URL.Path == "/draft" {
			w.Header().Set("Content-Type", "application/json")
			if r.Method == "POST" && r.Header.Get("Content-Type") == "application/json" {
				var b json.RawMessage
				if json.NewDecoder(http.MaxBytesReader(w, r.Body, 32768)).Decode(&b) != nil {
					http.Error(w, "400", 400)
					return
				}
				os.MkdirAll(filepath.Dir(path), 0700)
				if os.WriteFile(path, b, 0600) != nil {
					http.Error(w, "500", 500)
					return
				}
			}
			b, err := os.ReadFile(path)
			if err != nil {
				b = []byte("null")
			}
			w.Write(b)
			return
		}
		files.ServeHTTP(w, r)
	}))
}

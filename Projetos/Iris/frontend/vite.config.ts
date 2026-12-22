import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Em desenvolvimento, as chamadas à API passam pelo proxy do Vite: a interface e a API ficam
// na mesma origem e o backend não precisa de CORS. API_URL muda o destino (padrão: uvicorn local).
const API = process.env.API_URL ?? "http://127.0.0.1:8000";

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  // "@/" aponta para src/ (convenção do shadcn: "@/components/ui", "@/lib/utils").
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // A prévia estática é servida de uma subpasta qualquer: caminhos relativos e pasta própria.
  base: mode === "previa" ? "./" : "/",
  build: { outDir: mode === "previa" ? "dist-previa" : "dist" },
  server: {
    port: 5173,
    // changeOrigin: false mantém o Host do navegador (localhost:5173): a API confere a origem dos
    // pedidos que mudam estado (CSRF) e o cookie de sessão fica no mesmo endereço da interface.
    proxy: {
      "^/auth(/|$|\\?)": { target: API, changeOrigin: false },
      "^/documents(/|$|\\?)": { target: API, changeOrigin: false },
      "^/health(/|$)": { target: API, changeOrigin: false },
      "^/news(/|$|\\?)": { target: API, changeOrigin: false },
      "^/search(/|$|\\?)": { target: API, changeOrigin: false },
      "^/graph(/|$|\\?)": { target: API, changeOrigin: false },
      // conversa (SSE), motor prospectivo e Optimizer (Fases 4 e 5)
      "^/conversation(/|$)": { target: API, changeOrigin: false },
      "^/prospective(/|$|\\?)": { target: API, changeOrigin: false },
      "^/optimizer(/|$|\\?)": { target: API, changeOrigin: false },
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    css: false,
  },
}));

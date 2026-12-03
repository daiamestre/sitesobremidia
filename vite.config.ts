import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

// Trava: nenhuma chave secreta pode ir para o site (tudo que começa com VITE_ fica público no navegador)
const PROIBIDAS_NO_SITE = /^VITE_.*(SECRET|PASSWORD|SENHA|SERVICE_ROLE|PRIVATE|ACCESS_KEY|API_TOKEN|_TOKEN$)/i;
function travarChavesNoSite(mode: string) {
  const env = { ...process.env, ...loadEnv(mode, process.cwd(), "VITE_") };
  for (const nome of Object.keys(env)) {
    if (PROIBIDAS_NO_SITE.test(nome) && env[nome]) throw new Error(`[segurança] ${nome} parece chave secreta e iria para o site. Guarde em ~/.sobremidia-secrets/tokens.env sem o prefixo VITE_.`);
  }
}

// Player leve das TVs (Samsung/LG antigas): public/tv/ é ES5 puro e lê o endereço e a chave pública em tv/config.js,
// gerado aqui a partir do .env (a chave não fica no git).
function configDoPlayerDaTv(mode: string) {
  const env = { ...process.env, ...loadEnv(mode, process.cwd(), "VITE_") };
  const fonte = () => "window.SM_TV_CONFIG=" + JSON.stringify({
    url: env.VITE_SUPABASE_URL || "",
    key: env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY || "",
  }) + ";\n";
  return {
    name: "config-do-player-da-tv",
    configureServer(server: { middlewares: { use: (rota: string, fn: (req: unknown, res: { setHeader: (a: string, b: string) => void; end: (t: string) => void }) => void) => void } }) {
      server.middlewares.use("/tv/config.js", (_req, res) => {
        res.setHeader("Content-Type", "application/javascript; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.end(fonte());
      });
    },
    generateBundle(this: { emitFile: (a: { type: "asset"; fileName: string; source: string }) => void }) {
      this.emitFile({ type: "asset", fileName: "tv/config.js", source: fonte() });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => (travarChavesNoSite(mode), {
  server: {
    host: "::",
    port: 8080,
  },
  base: mode === "android" ? "./" : "/",
  plugins: [
    react(),
    configDoPlayerDaTv(mode),
    mode === "development" && componentTagger(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'autoUpdate',
      // F-377: o motor do Studio (>2 MB) não entra na pré-carga offline; derrubava o build da Vercel
      injectManifest: { globIgnores: ['**/node_modules/**/*', 'studio/motor/**'] },
      workbox: {
        cleanupOutdatedCaches: true,
      },
      includeAssets: ['favicon.ico', 'favicon-32x32.png', 'favicon-16x16.png', 'logo-3d.png', 'pwa-192x192.png', 'pwa-512x512.png', 'pwa-maskable-512x512.png'],
      manifest: {
        name: 'SOBRE MÍDIA Designer',
        short_name: 'SOBRE MÍDIA',
        description: 'Sistema de Digital Signage - Gerencie suas telas e conteúdos',
        theme_color: '#1e1b4b',
        background_color: '#0f172a',
        display: 'standalone',
        orientation: 'any',
        scope: '/',
        start_url: '/',
        categories: ['business', 'productivity', 'utilities'],
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: 'pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ],
        screenshots: [
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            form_factor: 'narrow'
          }
        ]
      },

      devOptions: {
        enabled: true,
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));

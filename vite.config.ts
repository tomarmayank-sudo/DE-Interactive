import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  const devGeminiKey = env.GEMINI_API_KEY || env.VITE_GEMINI_API_KEY || '';

  return {
    plugins: [
      react(),
      tailwindcss(),
      // Local dev-only middleware mirroring Vercel's /api/ai serverless function
      // so the key in .env.local stays strictly server-side during `npm run dev`
      // and is never bundled into `dist/`.
      {
        name: 'local-api-ai-proxy',
        apply: 'serve',
        configureServer(server) {
          server.middlewares.use('/api/ai', async (req, res) => {
            if (devGeminiKey && !process.env.GEMINI_API_KEY) {
              process.env.GEMINI_API_KEY = devGeminiKey;
            }

            let body: unknown = undefined;
            if (req.method === 'POST') {
              try {
                const chunks: Buffer[] = [];
                let total = 0;
                for await (const chunk of req) {
                  const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
                  total += buf.length;
                  if (total > 64 * 1024) {
                    res.statusCode = 413;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify({error: 'Payload too large'}));
                    return;
                  }
                  chunks.push(buf);
                }
                const raw = Buffer.concat(chunks).toString('utf8');
                body = raw ? JSON.parse(raw) : {};
              } catch {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({error: 'Invalid JSON request body.'}));
                return;
              }
            }

            try {
              const mod = await server.ssrLoadModule('/api/ai.ts');
              const resAdapter = {
                setHeader(name: string, value: string) {
                  res.setHeader(name, value);
                },
                status(code: number) {
                  res.statusCode = code;
                  return resAdapter;
                },
                json(payload: unknown) {
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify(payload));
                },
                end() {
                  res.end();
                },
              };
              await mod.default(
                {method: req.method, headers: req.headers, body},
                resAdapter
              );
            } catch {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({error: 'Local /api/ai proxy failed.'}));
            }
          });
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

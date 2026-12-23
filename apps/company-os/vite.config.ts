import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
// the Company OS service (server/main.ts); it proxies the dusk server and serves the built page
const service = process.env.DUSK_COMPANY_OS_SERVICE || "http://127.0.0.1:7490";

export default defineConfig({
  root: here("."),
  publicDir: false,
  plugins: [react(), tailwindcss()],
  build: { outDir: here("./dist"), emptyOutDir: true },
  server: {
    host: "127.0.0.1",
    port: Number(process.env.DUSK_COMPANY_OS_DEV_PORT) || 5290,
    fs: { allow: [here(".")] },
    proxy: {
      "/dusk-api": { target: service },
      "/api/os": { target: service },
    },
  },
  preview: { host: "127.0.0.1", port: Number(process.env.DUSK_COMPANY_OS_DEV_PORT) || 5290 },
});

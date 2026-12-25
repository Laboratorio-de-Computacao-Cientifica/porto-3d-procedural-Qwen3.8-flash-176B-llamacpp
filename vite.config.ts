import { defineConfig } from "vite";

// The port scene is generated procedurally: no external 3D assets are fetched,
// so the build only bundles TypeScript + Three.js.
export default defineConfig({
  build: {
    target: "es2022",
    outDir: "dist",
    sourcemap: false,
    chunkSizeWarningLimit: 1500,
  },
  server: {
    host: "127.0.0.1",
    port: 4321,
    strictPort: true,
  },
  preview: {
    host: "127.0.0.1",
    port: 4433,
    strictPort: true,
  },
});

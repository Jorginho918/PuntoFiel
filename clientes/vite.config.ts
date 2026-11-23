import { defineConfig } from "vitest/config";

// Tres páginas: la tarjeta del cliente (raíz), la caja (/caja/) y el panel del dueño (/caja/panel/, dentro de la app de la caja).
export default defineConfig({
  server: { port: 5173, strictPort: true },
  build: {
    rollupOptions: {
      input: {
        cliente: "index.html",
        caja: "caja/index.html",
        panel: "caja/panel/index.html",
      },
    },
  },
  test: {
    include: ["test/**/*.test.ts"],
    environment: "node",
  },
});

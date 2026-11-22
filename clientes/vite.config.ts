import { defineConfig } from "vitest/config";

// Tres páginas: la tarjeta del cliente (raíz), la caja (/caja/) y el panel del dueño (/panel/).
export default defineConfig({
  server: { port: 5173, strictPort: true },
  build: {
    rollupOptions: {
      input: {
        cliente: "index.html",
        caja: "caja/index.html",
        panel: "panel/index.html",
      },
    },
  },
  test: {
    include: ["test/**/*.test.ts"],
    environment: "node",
  },
});

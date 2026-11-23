import { defineConfig } from "vitest/config";

// Dos páginas: la tarjeta del cliente (raíz) y la caja (/caja/), que trae un menú con las estadísticas del negocio.
export default defineConfig({
  server: { port: 5173, strictPort: true },
  build: {
    rollupOptions: {
      input: {
        cliente: "index.html",
        caja: "caja/index.html",
      },
    },
  },
  test: {
    include: ["test/**/*.test.ts"],
    environment: "node",
  },
});

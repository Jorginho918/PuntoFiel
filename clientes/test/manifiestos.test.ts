import { describe, expect, it } from "vitest";
import indexCliente from "../index.html?raw";
import indexCaja from "../caja/index.html?raw";
import manifiestoCliente from "../public/manifest.webmanifest?raw";
import manifiestoCaja from "../public/caja.webmanifest?raw";
import redirecciones from "../public/_redirects?raw";

interface Manifiesto {
  name: string;
  short_name: string;
  start_url: string;
  scope: string;
  display: string;
  icons: { src: string; sizes: string }[];
}

/** Dos apps instaladas: la tarjeta del cliente y la de la caja, que también trae las estadísticas del negocio. */
const apps = [
  { nombre: "cliente", manifiesto: manifiestoCliente, pagina: indexCliente, ruta: "/", enlace: "/manifest.webmanifest" },
  { nombre: "caja", manifiesto: manifiestoCaja, pagina: indexCaja, ruta: "/caja/", enlace: "/caja.webmanifest" },
];

describe("manifiestos de instalación (una app por página)", () => {
  for (const app of apps) {
    describe(app.nombre, () => {
      it("la página enlaza su propio manifiesto", () => {
        expect(app.pagina).toContain(`<link rel="manifest" href="${app.enlace}" />`);
      });

      it("lleva la marca de Angelo: su nombre, sus colores y su logo", () => {
        const m = JSON.parse(app.manifiesto) as Manifiesto & { theme_color: string; background_color: string };
        expect(m.name).toContain("Angelo");
        expect(m.theme_color).toBe("#222428");
        expect(m.background_color).toBe("#f3f8f9");
        expect(app.pagina).toContain('<meta name="theme-color" content="#222428" />');
        expect(app.pagina).toContain('<link rel="icon" href="/favicon.png" type="image/png" />');
        expect(app.pagina).not.toMatch(/Don Caf|PuntoFiel/);
      });

      it("abre en su ruta y se instala como app independiente", () => {
        const m = JSON.parse(app.manifiesto) as Manifiesto;
        expect(m.start_url).toBe(app.ruta);
        expect(m.scope).toBe(app.ruta);
        expect(m.display).toBe("standalone");
        expect(m.icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
      });
    });
  }

  it("cada app tiene un nombre distinto para no confundirlas en el celular", () => {
    const nombres = apps.map((a) => (JSON.parse(a.manifiesto) as Manifiesto).short_name);
    expect(new Set(nombres).size).toBe(apps.length);
  });
});

describe("las estadísticas viven dentro de la app de la caja (un menú, una sola clave)", () => {
  it("las direcciones viejas del panel llevan a la caja", () => {
    expect(redirecciones).toMatch(/^\/panel\/?\s+\/caja\/\s+301$/m);
    expect(redirecciones).toMatch(/^\/caja\/panel\/?\s+\/caja\/\s+301$/m);
  });
});

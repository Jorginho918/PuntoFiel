import { describe, expect, it } from "vitest";
import indexCliente from "../index.html?raw";
import indexCaja from "../caja/index.html?raw";
import indexPanel from "../caja/panel/index.html?raw";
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

/** Dos apps instaladas: la tarjeta del cliente y la de la caja, que también trae el panel del dueño. */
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

describe("el panel del dueño vive dentro de la app de la caja", () => {
  it("la página del panel está en /caja/panel/, dentro del alcance de la caja, y usa el manifiesto de la caja", () => {
    const caja = JSON.parse(manifiestoCaja) as Manifiesto;
    expect("/caja/panel/".startsWith(caja.scope)).toBe(true);
    expect(indexPanel).toContain('<link rel="manifest" href="/caja.webmanifest" />');
  });

  it("la dirección vieja /panel/ lleva a la nueva", () => {
    expect(redirecciones).toMatch(/^\/panel\/?\s+\/caja\/panel\/\s+301$/m);
  });
});

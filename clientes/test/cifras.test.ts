import { describe, expect, it } from "vitest";
import type { RespuestaResumen } from "../src/compartido/api";
import { cifrasDelPanel } from "../src/panel/cifras";

function resumen(cambios: Partial<RespuestaResumen> = {}): RespuestaResumen {
  return {
    fecha: "2026-11-25",
    clientes: { totales: 42, nuevosHoy: 3 },
    hoy: { sellos: 17, visitas: 12, canjes: 2 },
    canjesTotales: 9,
    premiosPendientes: 4,
    ultimosCanjes: [],
    ...cambios,
  };
}

describe("cifrasDelPanel", () => {
  it("convierte el resumen en las cuatro tarjetas del panel", () => {
    expect(cifrasDelPanel(resumen())).toEqual([
      { titulo: "Clientes", valor: 42, detalle: "3 nuevos hoy" },
      { titulo: "Sellos de hoy", valor: 17, detalle: "12 visitas" },
      { titulo: "Canjes de hoy", valor: 2, detalle: "9 en total" },
      { titulo: "Premios por entregar", valor: 4, detalle: "tarjetas completas" },
    ]);
  });

  it("usa el singular cuando es uno", () => {
    const c = cifrasDelPanel(
      resumen({
        clientes: { totales: 1, nuevosHoy: 1 },
        hoy: { sellos: 1, visitas: 1, canjes: 1 },
        canjesTotales: 1,
        premiosPendientes: 1,
      }),
    );
    expect(c.map((x) => x.detalle)).toEqual(["1 nuevo hoy", "1 visita", "1 en total", "tarjeta completa"]);
  });

  it("con todo en cero no inventa nada ni muestra 'NaN'", () => {
    const c = cifrasDelPanel(
      resumen({
        clientes: { totales: 0, nuevosHoy: 0 },
        hoy: { sellos: 0, visitas: 0, canjes: 0 },
        canjesTotales: 0,
        premiosPendientes: 0,
      }),
    );
    expect(c.map((x) => x.valor)).toEqual([0, 0, 0, 0]);
    expect(c.map((x) => x.detalle)).toEqual(["0 nuevos hoy", "0 visitas", "0 en total", "tarjetas completas"]);
  });
});

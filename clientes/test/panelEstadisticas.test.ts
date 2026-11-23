import { describe, expect, it } from "vitest";
import type { RespuestaEstadisticas } from "../src/compartido/api";
import { barrasDeEstadisticas, totalesDeEstadisticas } from "../src/panel/estadisticas";

const cero = { sellos: 0, visitas: 0, canjes: 0, clientesNuevos: 0 };

function respuesta(sellosPorDia: number[]): RespuestaEstadisticas {
  const dias = sellosPorDia.map((sellos, i) => ({
    fecha: `2026-11-${String(19 + i).padStart(2, "0")}`,
    sellos,
    visitas: sellos,
    canjes: 0,
    clientesNuevos: 0,
  }));
  return { dias, totales: { ...cero, sellos: sellosPorDia.reduce((a, b) => a + b, 0) } };
}

describe("barrasDeEstadisticas", () => {
  it("el día con más sellos llena la barra y los demás se miden contra él", () => {
    const barras = barrasDeEstadisticas(respuesta([0, 5, 10]));
    expect(barras.map((b) => b.porcentaje)).toEqual([0, 50, 100]);
  });

  it("sin ningún sello todas las barras están en 0 (sin dividir entre cero)", () => {
    expect(barrasDeEstadisticas(respuesta([0, 0, 0])).map((b) => b.porcentaje)).toEqual([0, 0, 0]);
  });

  it("un día con muy pocos sellos igual se ve (barra mínima) para no parecer un día en cero", () => {
    const [pocos] = barrasDeEstadisticas(respuesta([1, 100]));
    expect(pocos?.porcentaje).toBeGreaterThan(0);
  });

  it("conserva los números de cada día y los pone en orden, con una etiqueta que incluye el día del mes", () => {
    const barras = barrasDeEstadisticas(respuesta([3, 4]));
    expect(barras.map((b) => b.fecha)).toEqual(["2026-11-19", "2026-11-20"]);
    expect(barras[0]).toMatchObject({ sellos: 3, visitas: 3 });
    expect(barras[0]?.etiqueta).toContain("19");
  });
});

describe("totalesDeEstadisticas", () => {
  it("arma las tarjetas de los totales de la semana", () => {
    const r: RespuestaEstadisticas = {
      dias: [],
      totales: { sellos: 52, visitas: 40, canjes: 6, clientesNuevos: 9 },
    };
    expect(totalesDeEstadisticas(r)).toEqual([
      { titulo: "Sellos", valor: 52, detalle: "40 visitas en 7 días" },
      { titulo: "Canjes", valor: 6, detalle: "en 7 días" },
      { titulo: "Clientes nuevos", valor: 9, detalle: "en 7 días" },
    ]);
  });

  it("usa el singular cuando es uno", () => {
    const r: RespuestaEstadisticas = { dias: [], totales: { sellos: 1, visitas: 1, canjes: 1, clientesNuevos: 1 } };
    expect(totalesDeEstadisticas(r)[0]?.detalle).toBe("1 visita en 7 días");
  });
});

import { describe, expect, it } from "vitest";
import { codigoDeBusqueda, urlDeSello } from "../src/compartido/enlaces";
import { milisegundosParaRenovar, segundosRestantes } from "../src/caja/renovacion";

describe("urlDeSello / codigoDeBusqueda (ida y vuelta del QR de la caja)", () => {
  it("el código viaja en ?c= y se recupera igual", () => {
    const codigo = "v1.abc-123.1764082800000.xYz_-9";
    const url = urlDeSello("https://puntofiel.pages.dev", codigo);
    expect(url).toBe(`https://puntofiel.pages.dev/?c=${encodeURIComponent(codigo)}`);
    expect(codigoDeBusqueda(new URL(url).search)).toBe(codigo);
  });

  it("ignora la barra final de la base", () => {
    expect(urlDeSello("https://x.test/", "a")).toBe("https://x.test/?c=a");
  });

  it.each(["", "?", "?otro=1", "?c="])("codigoDeBusqueda devuelve null para %j", (search) => {
    expect(codigoDeBusqueda(search)).toBeNull();
  });
});

describe("renovación del QR de la caja", () => {
  const ahora = new Date("2026-11-25T15:00:00Z");
  const vence = (segundos: number) => new Date(ahora.getTime() + segundos * 1000);

  it("pide el siguiente código 8 s antes de que venza el actual", () => {
    expect(milisegundosParaRenovar(vence(30), ahora)).toBe(22_000);
  });

  it("si ya casi vence, renueva en 1 s como mínimo (no en un bucle apretado)", () => {
    expect(milisegundosParaRenovar(vence(5), ahora)).toBe(1_000);
    expect(milisegundosParaRenovar(vence(-10), ahora)).toBe(1_000);
  });

  it("segundosRestantes redondea hacia arriba y nunca es negativo", () => {
    expect(segundosRestantes(vence(30), ahora)).toBe(30);
    expect(segundosRestantes(new Date(ahora.getTime() + 1500), ahora)).toBe(2);
    expect(segundosRestantes(vence(-3), ahora)).toBe(0);
  });
});

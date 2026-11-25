import { describe, expect, it } from "vitest";
import { codigoDeBusqueda, esComprobante, urlDeSello, urlDeTarjeta } from "../src/compartido/enlaces";
import { tokenDeHash } from "../src/compartido/token";
import { milisegundosParaRenovar, segundosRestantes, vencimientoLocal } from "../src/caja/renovacion";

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

  it("vencimientoLocal respeta el vencimiento del servidor cuando el reloj está bien", () => {
    expect(vencimientoLocal(vence(30), ahora)).toEqual({ vence: vence(30), desfase: false });
  });

  it("si el reloj de la tablet está adelantado (el código ya 'venció'), asume 30 s y avisa del desfase", () => {
    const r = vencimientoLocal(vence(-600), ahora);
    expect(r).toEqual({ vence: vence(30), desfase: true });
  });

  it("si el reloj de la tablet está atrasado (el código dura horas), asume 30 s y avisa del desfase", () => {
    const r = vencimientoLocal(vence(3600), ahora);
    expect(r).toEqual({ vence: vence(30), desfase: true });
  });

  it("un código que le queda poco (pero aún positivo) no se considera desfase", () => {
    expect(vencimientoLocal(vence(2), ahora).desfase).toBe(false);
  });

  it("segundosRestantes redondea hacia arriba y nunca es negativo", () => {
    expect(segundosRestantes(vence(30), ahora)).toBe(30);
    expect(segundosRestantes(new Date(ahora.getTime() + 1500), ahora)).toBe(2);
    expect(segundosRestantes(vence(-3), ahora)).toBe(0);
  });
});

describe("esComprobante", () => {
  it("reconoce el comprobante de reserva (r1) y no el código de la caja (v1) ni basura", () => {
    expect(esComprobante("r1.abc.123.firma")).toBe(true);
    expect(esComprobante("v1.abc.123.firma")).toBe(false);
    expect(esComprobante("")).toBe(false);
    expect(esComprobante("cualquier-cosa")).toBe(false);
  });
});

describe("urlDeTarjeta", () => {
  it("arma el enlace de la tarjeta con el código en el fragmento (#t=), que nunca viaja al servidor", () => {
    expect(urlDeTarjeta("https://puntofiel-8k1.pages.dev", "abc123")).toBe("https://puntofiel-8k1.pages.dev/#t=abc123");
  });

  it("no duplica la barra final de la dirección base", () => {
    expect(urlDeTarjeta("https://puntofiel-8k1.pages.dev/", "abc123")).toBe("https://puntofiel-8k1.pages.dev/#t=abc123");
  });

  it("lo que arma es lo mismo que la web sabe leer de vuelta", () => {
    const enlace = urlDeTarjeta("https://x.pages.dev", "tok-en_1");
    expect(tokenDeHash(new URL(enlace).hash)).toBe("tok-en_1");
  });
});
